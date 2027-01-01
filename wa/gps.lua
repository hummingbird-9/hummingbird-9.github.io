-- WebAndreas GPS for the MoonLoader-compatible Lua runtime.
-- Set a waypoint on the game's map (T or the right mouse button); the route is drawn on the
-- minimap and the full map by the port's native map pass. F6 toggles the route.
script_name('WebAndreas GPS')
script_author('WebAndreas')
script_version('0.5')
script_description('Map route to the map waypoint, drawn on the minimap and full map')

local route
local routeStartX, routeStartY
local targetX, targetY
local lastTry = 0
local pathNodesLoaded = false
local showRoute = true
local drawStartIndex = 1

local function distance2d(x1, y1, x2, y2)
    local dx, dy = x2 - x1, y2 - y1
    return math.sqrt(dx * dx + dy * dy)
end

-- The native route buffer holds the part still ahead; the full route stays for the distance and reroute checks.
local function refreshMapRoute()
    if showRoute and route then
        local remaining = {}
        for i = drawStartIndex, #route do
            remaining[#remaining + 1] = route[i]
        end
        setMapRoute(remaining)
    else
        clearMapRoute()
    end
end

local function pointDistanceToRoute(x, y)
    if not route then
        return nil
    end
    local best, bestIndex = 1.0e30, 1
    for i = 1, #route do
        local point = route[i]
        local distance = distance2d(x, y, point.x, point.y)
        if distance < best then
            best, bestIndex = distance, i
        end
    end
    return best, bestIndex
end

local function computeRoute()
    local set, x, y, z = getTargetBlipCoordinates()
    if not set then
        route = nil
        drawStartIndex = 1
        targetX, targetY = nil, nil
        clearMapRoute()
        return
    end
    local ped = playerPed
    if not ped then
        return
    end
    local px, py, pz = getCharCoordinates(ped)
    if not px then
        return
    end

    lastTry = getGameTimer()
    targetX, targetY = x, y
    if not pathNodesLoaded then
        loadPathNodes()
        pathNodesLoaded = true
    end

    local path = findPath(px, py, pz, x, y, z, 400)
    if not path or #path < 2 then
        route = nil
        drawStartIndex = 1
        clearMapRoute()
        return
    end
    if distance2d(path[1].x, path[1].y, px, py) > distance2d(path[#path].x, path[#path].y, px, py) then
        local reversed = {}
        for i = #path, 1, -1 do
            reversed[#reversed + 1] = path[i]
        end
        path = reversed
    end
    route = path
    routeStartX, routeStartY = px, py
    drawStartIndex = 1
    refreshMapRoute()
end

function main()
    local tick = 0
    local lastX, lastY
    local offRouteCached
    while true do
        if wasKeyPressed(0x75) then
            showRoute = not showRoute
            refreshMapRoute()
        end

        local set, x, y, z = getTargetBlipCoordinates()
        if set then
            if not targetX or distance2d(targetX, targetY, x, y) > 8.0 then
                route = nil
                drawStartIndex = 1
                offRouteCached = nil
                lastX, lastY = nil, nil
                clearMapRoute()
                targetX, targetY = x, y
                lastTry = 0
            end
            local px, py = getCharCoordinates(playerPed)
            if px then
                tick = tick + 1
                local moved = not lastX or distance2d(lastX, lastY, px, py) > 8.0
                -- The route is a few hundred nodes long; scan it a few times a second, not every frame.
                if route and (moved or tick % 15 == 0) then
                    local offRoute, nearest = pointDistanceToRoute(px, py)
                    offRouteCached = offRoute
                    -- Drop the part of the line already driven: the buffer starts at the node just behind the player.
                    if showRoute and nearest and offRoute and offRoute < 50.0 then
                        local start = nearest > 1 and nearest - 1 or nearest
                        -- Keep the last segment: the line runs to the waypoint until the route is replaced or cleared.
                        if start > #route - 1 then
                            start = #route - 1
                        end
                        if start > drawStartIndex then
                            drawStartIndex = start
                            refreshMapRoute()
                        end
                    end
                    lastX, lastY = px, py
                end
                local needsRoute = route == nil or (offRouteCached and offRouteCached > 120.0)
                if needsRoute and getGameTimer() - lastTry > 4000 then
                    computeRoute()
                    offRouteCached = nil
                end
            end
        elseif targetX then
            route = nil
            offRouteCached = nil
            lastX, lastY = nil, nil
            clearMapRoute()
            targetX, targetY = nil, nil
        end
        wait(0)
    end
end
