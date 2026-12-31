using UnrealBuildTool;

public class MuseumTarget : TargetRules
{
    public MuseumTarget(TargetInfo target) : base(target)
    {
        Type=TargetType.Game;
        DefaultBuildSettings=BuildSettingsVersion.V5;
        ExtraModuleNames.Add("Museum");
    }
}
