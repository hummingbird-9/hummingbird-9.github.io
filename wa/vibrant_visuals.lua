-- Vibrant Visuals — built-in WebAndreas shader preset driven through the Lua shader-uniform API.
-- Enable it from the MODS page (VIBRANT VISUALS toggle). The renderer reads these uniforms per frame and applies the
-- post-process colour grade; the script never touches WebGL/WebGPU directly.
script_name('Vibrant Visuals')
script_author('WebAndreas')
script_version('1.0')
script_description('Vibrant post-processing colour grade and glow preset via Lua shader uniforms')

local preset = {
    saturation = 1.18,
    vibrance = 0.42,
    contrast = 1.10,
    bloom = 0.35,
    gamma = 1.02,
    temperature = 0.22,
    vignette = 0.18,
    hue = -4.0,
}

local function apply()
    for name, value in pairs(preset) do
        setShaderUniform(name, value)
    end
end

function main()
    wait(500)
    apply()
    print('Vibrant Visuals enabled')
    while true do
        wait(2000)
        apply()
    end
end
