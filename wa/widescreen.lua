-- WebAndreas Widescreen Fix.
-- The 3D camera part uses the native PC addresses: the menu's widescreen byte at 0xBA6793 and the camera's
-- wide-screen flag at 0xB6F065, written through CLEO's real 0A8C write_memory opcode. A native CLEO script can use
-- the same two 0A8C commands; older WebAndreas builds fall back to port opcode 0x7F01.
-- Port opcode 0x7F02 enables the HUD/UI aspect fix (height-based radar, bars, text and menu-macro scaling), which has
-- no native SCM opcode. The canvas aspect is re-checked so resizing the browser window re-applies it.
script_name('Widescreen Fix')
script_author('WebAndreas')
script_version('1.2')
script_description('Widescreen aspect/FOV fix through CLEO 0A8C')

local wide = nil

local function writeByte(address, value)
    return runOpcode(0x0A8C, {{"i", address}, {"i", 1}, {"i", value}, {"i", 1}}, "")
end

local function apply(force)
    local width, height = getScreenResolution()
    if not width or width <= 0 or not height or height <= 0 then
        return
    end
    local enabled = (width / height) >= 1.5
    if not force and enabled == wide then
        return
    end
    wide = enabled

    -- Native path: 0A8C write_memory. 0xBA6793 is FrontEndMenuManager.m_PrefsUseWideScreen; 0xB6F065 is
    -- TheCamera.m_WideScreenOn. The second write clears the cinematic wide-screen flag.
    local wrote = writeByte(0xBA6793, enabled and 1 or 0)
    if wrote then
        writeByte(0xB6F065, 0)
    else
        runOpcode(0x7F01, {{"i", enabled and 1 or 0}}, "")
    end
    runOpcode(0x02A3, {{"i", 0}}, "")
    runOpcode(0x7F02, {{"i", enabled and 1 or 0}}, "")
    print(string.format('widescreen fix: %dx%d, wide=%s', width, height, tostring(enabled)))
end

function main()
    wait(500)
    apply(true)
    while true do
        wait(2000)
        apply(false)
    end
end
