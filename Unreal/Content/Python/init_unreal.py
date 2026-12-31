"""Create the editable surface material once, on the first editor launch."""
import unreal

DEST = "/Game/Station/M_Hall"
ed = unreal.MaterialEditingLibrary

def build():
    if unreal.EditorAssetLibrary.does_asset_exist(DEST):
        return
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    mat = tools.create_asset("M_Hall", "/Game/Station", unreal.Material, unreal.MaterialFactoryNew())
    mat.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
    mat.set_editor_property("two_sided", True)
    def node(cls, x, y):
        return ed.create_material_expression(mat, cls, x, y)
    def connect(a, output, b, pin):
        if ed.connect_material_expressions(a, output, b, pin):
            return
        if output == "RGB" and ed.connect_material_expressions(a, "", b, pin):
            return
        raise RuntimeError("Cannot connect material input " + pin)
    def sample(key, y):
        n = node(unreal.MaterialExpressionTextureSampleParameter2D, -900, y)
        n.set_editor_property("parameter_name", key)
        n.set_editor_property("texture", unreal.load_asset("/Engine/EngineResources/WhiteSquareTexture"))
        return n
    albedo=sample("Pigment", -460)
    lightmap=sample("Lightmap", 260)
    uv=node(unreal.MaterialExpressionTextureCoordinate, -1150, 260)
    uv.set_editor_property("coordinate_index", 1)
    connect(uv, "", lightmap, "UVs")
    vertices=node(unreal.MaterialExpressionVertexColor, -880, 40)
    choose=node(unreal.MaterialExpressionLinearInterpolate, -540, 160)
    connect(vertices, "RGB", choose, "A")
    connect(lightmap, "RGB", choose, "B")
    connect(vertices, "A", choose, "Alpha")
    tint=node(unreal.MaterialExpressionVectorParameter, -590, -225)
    tint.set_editor_property("parameter_name", "Tint")
    tint.set_editor_property("default_value", unreal.LinearColor(1,1,1,1))
    color=node(unreal.MaterialExpressionMultiply, -314, -440)
    connect(albedo, "RGB", color, "A")
    connect(tint, "", color, "B")
    brightness=node(unreal.MaterialExpressionVectorParameter, -335, 30)
    brightness.set_editor_property("parameter_name", "Glow")
    brightness.set_editor_property("default_value", unreal.LinearColor(0,0,0,1))
    combine=node(unreal.MaterialExpressionAdd, -146, 35)
    connect(brightness, "", combine, "A")
    connect(choose, "", combine, "B")
    lit=node(unreal.MaterialExpressionMultiply, 68, -243)
    connect(color, "", lit, "A")
    connect(combine, "", lit, "B")
    ed.connect_material_property(lit, "", unreal.MaterialProperty.MP_EMISSIVE_COLOR)
    ed.recompile_material(mat)
    unreal.EditorAssetLibrary.save_loaded_asset(mat, only_if_is_dirty=False)

build()
