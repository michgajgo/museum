using UnrealBuildTool;
using System.IO;
public class Museum : ModuleRules
{
    public Museum(ReadOnlyTargetRules target) : base(target)
    {
        PCHUsage=PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new[]{"Core","CoreUObject","Engine","InputCore","Json","ProceduralMeshComponent"});
        // The editor reads the source data directly and never writes to Engine/Binaries.
        if (target.Type == TargetType.Editor) return;
        string dir=Path.GetFullPath(Path.Combine(ModuleDirectory,"../../../Museum/Assets/StreamingAssets/Hall"));
        foreach(string asset in Directory.GetFiles(dir))
        {
            if(!asset.EndsWith(".meta"))
                RuntimeDependencies.Add("$(TargetOutputDir)/Hall/"+Path.GetFileName(asset),asset,StagedFileType.NonUFS);
        }
    }
}
