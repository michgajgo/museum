using System;
using System.IO;
using System.Linq;
using Museum;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;

public static class MuseumBuild
{
    const string ScenePath = "Assets/Scenes/Station.unity";

    [MenuItem("Museum/Prepare and check scene")]
    public static void Prepare()
    {
        var rp=AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>("Assets/Settings/PC_RPAsset.asset");
        if(rp==null || !rp.supportsHDR)throw new InvalidOperationException("URP with HDR is required");
        GraphicsSettings.defaultRenderPipeline=rp;
        var shader=AssetDatabase.LoadAssetAtPath<Shader>("Assets/Station/Station.shader");
        if(!shader || ShaderUtil.ShaderHasError(shader))throw new InvalidDataException("Station surface shader");
        var data=Plan.Read(Path.Combine(Application.streamingAssetsPath,"Hall"));
        if(data.slopes.Length%6!=0 || data.solids.Length%8!=0 || data.types.Length==0)
            throw new InvalidDataException("Invalid walkable surfaces");
        var mesh=NightWalk.ReadMesh(data);
        Debug.Log($"Station geometry validated: {mesh.vertexCount} vertices, {mesh.subMeshCount} groups");
        UnityEngine.Object.DestroyImmediate(mesh);
        Vector3 pos=new Vector3(0,0,13.129f);
        data.Slide(ref pos,new Vector2(0,17));
        if(pos.z<29 || Mathf.Abs(pos.y+.9f)>.02f) throw new InvalidOperationException("Gate is inaccessible");
        var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
        var player=new GameObject("Visitor");
        player.tag="MainCamera";
        player.transform.position=new Vector3(0,1.641f,-13.129f);
        player.transform.rotation=Quaternion.Euler(2.29f,0,0);
        var camera=player.AddComponent<Camera>();
        camera.nearClipPlane=.045f;camera.fieldOfView=62;
        camera.GetUniversalAdditionalCameraData().renderPostProcessing=true;
        player.AddComponent<NightWalk>().surfaceShader=shader;
        EditorSceneManager.SaveScene(scene,ScenePath);
        EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene(ScenePath,true)};
        PlayerSettings.productName="Museum";
        PlayerSettings.companyName="Museum";
        PlayerSettings.SplashScreen.show=false;
        PlayerSettings.fullScreenMode=FullScreenMode.FullScreenWindow;
        AssetDatabase.SaveAssets();
        Debug.Log("Museum scene ready");
    }

    [MenuItem("Museum/Build Linux player")]
    public static void BuildLinux()
    {
        Prepare();
        var result=BuildPipeline.BuildPlayer(new BuildPlayerOptions{
            scenes=new[]{ScenePath}, locationPathName="Builds/Linux/Museum.x86_64",
            target=BuildTarget.StandaloneLinux64, options=BuildOptions.CompressWithLz4
        });
        if(result.summary.result!=BuildResult.Succeeded)throw new Exception("Build failed: "+result.summary.result);
        Debug.Log("Museum Linux player built");
    }
}
