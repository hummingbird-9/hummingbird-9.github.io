-- memory_bridge.lua ??? PlutoLoader helpers for the unified PC-address mapper.
--
-- The C++ runtime already exposes the same functions as globals. Requiring this module gives scripts a namespaced,
-- MoonLoader-friendly API and documents the virtual-protect argument (accepted and ignored in wasm).
--
--   local mem = require('memory_bridge')
--   local money = mem.readMemory(0xB7CE50, 4)
--   mem.writeMemory(0xB7CE50, 4, 5000)
--   mem.setShaderUniform('bloom', 0.35)
--   mem.dumpMapperMisses()
--
-- Classic 1.0 addresses are translated by WebAndreas; unknown addresses are logged once and return 0/nil instead of
-- touching an invalid pointer.

local M = {}

local function addressOf(value)
    if type(value) == 'number' then
        return value
    end
    return tonumber(value) or 0
end

function M.readMemory(address, size, virtualProtect)
    return readMemory(addressOf(address), size or 4, virtualProtect)
end

function M.writeMemory(address, size, value, virtualProtect)
    return writeMemory(addressOf(address), size or 4, value, virtualProtect)
end

function M.getInt8(address) return memory.getint8(addressOf(address)) end
function M.getInt16(address) return memory.getint16(addressOf(address)) end
function M.getInt32(address) return memory.getint32(addressOf(address)) end
function M.getUInt8(address) return memory.getuint8(addressOf(address)) end
function M.getUInt16(address) return memory.getuint16(addressOf(address)) end
function M.getUInt32(address) return memory.getuint32(addressOf(address)) end
function M.getFloat(address) return memory.getfloat(addressOf(address)) end

function M.setInt8(address, value) return memory.setint8(addressOf(address), value) end
function M.setInt16(address, value) return memory.setint16(addressOf(address), value) end
function M.setInt32(address, value) return memory.setint32(addressOf(address), value) end
function M.setFloat(address, value) return memory.setfloat(addressOf(address), value) end

function M.setShaderUniform(name, value)
    return setShaderUniform(name, value)
end

function M.dumpMapperMisses()
    return dumpMapperMisses()
end

function M.getMapperMisses()
    return getMapperMisses()
end

return M

