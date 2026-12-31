using UnrealBuildTool;

public class MuseumEditorTarget : TargetRules
{
    public MuseumEditorTarget(TargetInfo target) : base(target)
    {
        Type=TargetType.Editor;
        DefaultBuildSettings=BuildSettingsVersion.V5;
        ExtraModuleNames.Add("Museum");
    }
}
