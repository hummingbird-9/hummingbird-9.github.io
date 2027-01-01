-- streamer.lua — non-blocking asset streamer for PlutoLoader / WebAndreas.
--
-- The browser's file reads are synchronous (the game worker cannot await fetch), so a large DFF/TXD/IFP read from a
-- cold cache freezes the frame. This module asks the page to prefetch the asset's chunks ahead of time, polls a shared
-- status word without blocking, and only then calls the normal loader. Custom assets load at most one per frame.
--
--   local streamer = require('streamer')
--
--   streamer.addDff('moonloader/my-object.dff', 3120, {
--       onLoaded = function(ok) print('object model ready', ok) end,
--       onFailed = function(reason) print('object failed', reason) end,
--   })
--   streamer.addTxd('moonloader/my-object.txd', 'myobject')
--   streamer.addTxdForModel('moonloader/my-object.txd', 3120)
--   streamer.addIfp('moonloader/custom.ifp')
--   streamer.requestModel(411)       -- game streaming without loadAllModelsNow()
--
-- Paths are relative to the game folder, like loadDff/loadTxd/loadIfp. The streamer starts its own lua_thread the
-- first time a job is added; call streamer.stop() to end it.

local streamer = {}

local jobs = {}
local jobList = {}
local finishedIds = {}
local nextId = 0
local running = false
local generation = 0
local BUDGET = 1            -- custom assets loaded per frame (parsing still runs on the game thread)
local DEFAULT_TIMEOUT = 900 -- frames (~15s at 60fps) before a stuck prefetch is reported as failed
local MAX_FINISHED_JOBS = 256 -- bounded history kept for getJob/getState after a job completes

local function fire(callback, ...)
    if type(callback) == 'function' then
        local ok, err = pcall(callback, ...)
        if not ok then
            print('streamer callback error: ' .. tostring(err))
        end
    end
end

local function finishJob(job, state, result)
    if job.state == 'loaded' or job.state == 'failed' then
        return
    end
    job.state = state
    local callback
    if state == 'loaded' then
        job.result = result
        callback = job.onLoaded
    else
        job.error = result
        callback = job.onFailed
    end
    -- Release the callbacks once the job is done; keeping them on the job table pinned their closures and captured
    -- values, and the job list was scanned every frame without ever being compacted.
    job.onLoaded = nil
    job.onFailed = nil
    fire(callback, result)
    finishedIds[#finishedIds + 1] = job.id
    if #finishedIds > MAX_FINISHED_JOBS then
        local oldId = table.remove(finishedIds, 1)
        jobs[oldId] = nil
    end
end

local function loadJob(job)
    if job.kind == 'dff' then
        return loadDff(job.path, job.target)
    elseif job.kind == 'txd' then
        return loadTxd(job.path, job.target)
    elseif job.kind == 'txd_model' then
        return loadTxdForModel(job.path, job.target)
    elseif job.kind == 'ifp' then
        return loadIfp(job.path)
    end
    return false
end

local function pump()
    -- Drop completed entries before iterating; callbacks fired below may append new jobs to jobList, so this is done
    -- with a fresh table rather than mutating in place.
    local active = {}
    for i = 1, #jobList do
        local job = jobList[i]
        if job and job.state ~= 'loaded' and job.state ~= 'failed' then
            active[#active + 1] = job
        end
    end
    jobList = active
    local loadedThisFrame = 0
    local count = #jobList
    for i = 1, count do
        local job = jobList[i]
        if job and job.state == 'waiting' then
            local status = streamerStatus(job.slot)
            if status == 1 then
                job.state = 'ready'
            elseif status == 2 then
                finishJob(job, 'failed', 'prefetch failed')
            else
                job.waitFrames = job.waitFrames + 1
                if job.timeoutFrames > 0 and job.waitFrames > job.timeoutFrames then
                    finishJob(job, 'failed', 'prefetch timeout')
                end
            end
        end
    end

    for i = 1, count do
        local job = jobList[i]
        if job and job.state == 'model_wait' then
            if hasModelLoaded(job.modelId) then
                finishJob(job, 'loaded', job.modelId)
            else
                job.waitFrames = job.waitFrames + 1
                if job.timeoutFrames > 0 and job.waitFrames > job.timeoutFrames then
                    finishJob(job, 'failed', 'model request timeout')
                end
            end
        end
    end

    for i = 1, count do
        local job = jobList[i]
        if job and job.state == 'ready' then
            if loadedThisFrame >= BUDGET then
                break
            end
            loadedThisFrame = loadedThisFrame + 1
            local ok, result = pcall(loadJob, job)
            if ok and result then
                finishJob(job, 'loaded', result)
            elseif ok then
                finishJob(job, 'failed', 'loader returned false')
            else
                finishJob(job, 'failed', tostring(result))
            end
        end
    end
end

local function ensureRunning()
    if running then
        return
    end
    running = true
    generation = generation + 1
    local myGeneration = generation
    lua_thread.create(function()
        while running and myGeneration == generation do
            pump()
            wait(0)
        end
    end)
end

local function addJob(kind, path, target, opts)
    nextId = nextId + 1
    local id = nextId
    opts = type(opts) == 'table' and opts or {onLoaded = opts}
    local job = {
        id = id,
        kind = kind,
        path = path,
        target = target,
        state = 'waiting',
        waitFrames = 0,
        timeoutFrames = opts.timeoutFrames or DEFAULT_TIMEOUT,
        onLoaded = opts.onLoaded,
        onFailed = opts.onFailed,
    }
    job.slot = streamerPrefetch(path)
    if not job.slot or job.slot < 0 then
        job.state = 'ready'
    end
    jobs[id] = job
    jobList[#jobList + 1] = job
    ensureRunning()
    return id
end

function streamer.addDff(path, modelId, opts)
    return addJob('dff', path, modelId, opts)
end

function streamer.addTxd(path, name, opts)
    return addJob('txd', path, name, opts)
end

function streamer.addTxdForModel(path, modelId, opts)
    return addJob('txd_model', path, modelId, opts)
end

function streamer.addIfp(path, opts)
    return addJob('ifp', path, nil, opts)
end

-- Requests a base-game model through the normal streamer and calls back once hasModelLoaded() is true. Unlike
-- loadAllModelsNow() this never blocks the frame.
function streamer.requestModel(modelId, opts)
    nextId = nextId + 1
    local id = nextId
    opts = type(opts) == 'table' and opts or {onLoaded = opts}
    requestModel(modelId)
    local job = {
        id = id,
        kind = 'model',
        modelId = modelId,
        state = 'model_wait',
        waitFrames = 0,
        timeoutFrames = opts.timeoutFrames or DEFAULT_TIMEOUT,
        onLoaded = opts.onLoaded,
        onFailed = opts.onFailed,
    }
    jobs[id] = job
    jobList[#jobList + 1] = job
    ensureRunning()
    return id
end

-- Low-level page prefetch: returns a slot whose status is streamer.getStatus(slot) (0 loading, 1 ready, 2 failed).
function streamer.prefetch(path)
    return streamerPrefetch(path)
end

function streamer.getStatus(slot)
    if not slot or slot < 0 then
        return 1
    end
    return streamerStatus(slot)
end

function streamer.isReady(slot)
    return streamer.getStatus(slot) == 1
end

function streamer.getJob(id)
    return jobs[id]
end

function streamer.getState(id)
    local job = jobs[id]
    return job and job.state or 'unknown'
end

function streamer.isDone(id)
    local job = jobs[id]
    return job ~= nil and (job.state == 'loaded' or job.state == 'failed')
end

function streamer.pending()
    local n = 0
    for i = 1, #jobList do
        local state = jobList[i].state
        if state == 'waiting' or state == 'ready' or state == 'model_wait' then
            n = n + 1
        end
    end
    return n
end

function streamer.setBudget(n)
    BUDGET = math.max(1, math.floor(tonumber(n) or 1))
end

function streamer.start()
    ensureRunning()
end

function streamer.stop()
    running = false
end

function streamer.clear()
    jobs = {}
    jobList = {}
    finishedIds = {}
end

return streamer
