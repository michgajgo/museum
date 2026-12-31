using System;
using System.IO;
using System.Collections.Generic;
using System.IO.Compression;
using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Museum
{
    [Serializable] public class Surface
    {
        public string map;
        public float[] color;
        public float spec, emit;
        public int kind;
    }

    [Serializable] public class Batch
    {
        public int start, count, material, zone;
    }

    [Serializable] public class Plan
    {
        public Surface[] types;
        public Batch[] groups;
        public float[] solids, slopes, lights;

        public static Plan Read(string directory)
        {
            // JsonUtility does not support arrays of arrays. All rows have fixed strides.
            var serialized = File.ReadAllText(Path.Combine(directory,"station.json"));
            return JsonUtility.FromJson<Plan>(serialized.Replace("[[","[").Replace("],[",",").Replace("]]","]"));
        }

        public float Height(float x, float z, float previous)
        {
            float best = float.NegativeInfinity;
            for(int i=0;i<slopes.Length;i+=6)
            {
                float t = (z-slopes[i+2])/(slopes[i+3]-slopes[i+2]);
                if(t<0 || t>1 || Mathf.Abs(x-slopes[i])>slopes[i+1]) continue;
                float h=Mathf.Lerp(slopes[i+4],slopes[i+5],t);
                if(h<=previous+.24f) best=Mathf.Max(best,h);
            }
            return best;
        }

        public void Slide(ref Vector3 feet, Vector2 delta)
        {
            int steps=Mathf.Max(1,Mathf.CeilToInt(delta.magnitude/.075f));
            for(int step=0;step<steps;step++)
            {
                float x=feet.x+delta.x/steps, z=feet.z+delta.y/steps;
                float y=Height(x,z,feet.y);
                if(y<feet.y-.27f) {
                    x=feet.x;
                    y=Height(x,z,feet.y);
                    if(y<feet.y-.27f) {x+=delta.x/steps; z=feet.z; y=Height(x,z,feet.y);}
                    if(y<feet.y-.27f) continue;
                }
                for(int j=0;j<solids.Length;j+=8)
                {
                    if(y+.12f>=solids[j+5] || y+1.76f<=solids[j+4]) continue;
                    float c=solids[j+6], s=solids[j+7], X=x-solids[j], Z=z-solids[j+1];
                    float u=X*c-Z*s,v=X*s+Z*c;
                    u-=Mathf.Clamp(u,-solids[j+2],solids[j+2]);
                    v-=Mathf.Clamp(v,-solids[j+3],solids[j+3]);
                    float len=Mathf.Sqrt(u*u+v*v);
                    if(len<.236f && len>.0001f) {
                        float r=.236f/len-1;
                        x+=r*(u*c+v*s); z+=r*(v*c-u*s);
                    }
                }
                float h=Height(x,z,feet.y);
                if(h>=feet.y-.27f) feet=new Vector3(x,h,z);
            }
        }
    }

    public sealed class NightWalk : MonoBehaviour
    {
        public Shader surfaceShader;
        static string Root => Path.Combine(Application.streamingAssetsPath,"Hall");
        readonly Dictionary<string,Texture2D> textures=new Dictionary<string,Texture2D>();
        readonly List<UnityEngine.Object> owned=new List<UnityEngine.Object>();
        Vector3 feet=new Vector3(0,0,13.129f);
        Vector2 velocity;
        float stepPhase, weight, yaw, pitch=2.29f, altitude;
        Camera main, mirror;
        RenderTexture reflected;
        Plan plan;

        Texture2D Picture(string name)
        {
            if(string.IsNullOrEmpty(name))return Texture2D.whiteTexture;
            if(textures.TryGetValue(name,out var found)) return found;
            var t=new Texture2D(2,2,TextureFormat.RGB24,name!="light",true);
            t.wrapMode=name=="light" ? TextureWrapMode.Clamp:TextureWrapMode.Repeat;
            t.anisoLevel=4;
            if(!ImageConversion.LoadImage(t,File.ReadAllBytes(Path.Combine(Root,name+".jpg")),true))
                throw new IOException(name);
            textures[name]=t;
            owned.Add(t);
            return t;
        }

        public static Mesh ReadMesh(Plan data)
        {
            using var input=File.OpenRead(Path.Combine(Root,"station.bin.gz"));
            using var decompressor=new GZipStream(input,CompressionMode.Decompress);
            using var stream=new MemoryStream();
            decompressor.CopyTo(stream);
            stream.Position=0;
            using var reader=new BinaryReader(stream);
            int count=reader.ReadInt32(), length=reader.ReadInt32();
            if(stream.Length!=8L+20L*count+4L*length) throw new InvalidDataException("Invalid station mesh.");
            var pos=new Vector3[count];var normal=new Vector3[count];
            var lighting=new Color32[count];
            var tex=new Vector2[count];var atlas=new Vector2[count];
            for(int i=0;i<count;i++)
            {
                pos[i]=new Vector3(reader.ReadInt16(), reader.ReadInt16(),-reader.ReadInt16())*.001f;
                normal[i]=new Vector3(reader.ReadSByte(),reader.ReadSByte(),-reader.ReadSByte())/127;
                lighting[i]=new Color32(reader.ReadByte(),reader.ReadByte(),reader.ReadByte(),255);
                tex[i]=new Vector2(reader.ReadInt16(), reader.ReadInt16())/512;
                atlas[i]=new Vector2(reader.ReadUInt16(),reader.ReadUInt16())/65535;
            }
            int[] indices=new int[length];
            for(int i=0;i<length;i+=3){
                indices[i]=reader.ReadInt32();indices[i+2]=reader.ReadInt32();indices[i+1]=reader.ReadInt32();
            }
            var mesh=new Mesh{name="Station",indexFormat=IndexFormat.UInt32,vertices=pos,normals=normal,colors32=lighting,uv=tex,uv2=atlas,subMeshCount=data.groups.Length};
            for(int i=0;i<data.groups.Length;i++){
                var group=data.groups[i];
                mesh.SetTriangles(indices,group.start,group.count,i,false);
            }
            mesh.RecalculateBounds();
            return mesh;
        }

        Material Configure(Surface s)
        {
            var mat=new Material(surfaceShader){name=s.map+" / "+s.kind};
            owned.Add(mat);
            mat.SetTexture("_Pigment",Picture(s.map));
            mat.SetTexture("_Normal",Picture(s.map=="" || s.map=="print"?"":s.map+"-n"));
            mat.SetTexture("_Print",Picture("print"));
            mat.SetTexture("_Irradiance",Picture("light"));
            mat.SetVector("_Dye",new Vector4(s.color[0],s.color[1],s.color[2],s.spec));
            mat.SetVector("_Info",new Vector4(s.kind,s.emit,s.map=="" || s.map=="print"?0:1,0));
            return mat;
        }

        void Awake()
        {
            main=GetComponent<Camera>();
            main.fieldOfView=62;main.nearClipPlane=.045f;main.farClipPlane=85;
            main.clearFlags=CameraClearFlags.SolidColor;
            main.backgroundColor=new Color(.002f,.004f,.008f);
            var cam=main.GetUniversalAdditionalCameraData();
            cam.renderPostProcessing=true;
            cam.antialiasing=AntialiasingMode.FastApproximateAntialiasing;
            plan=Plan.Read(Root);
            var mesh=ReadMesh(plan);owned.Add(mesh);
            var mats=Array.ConvertAll(plan.types,Configure);
            var solid=new GameObject("Grand Hall • Galleries • Forecourt");
            solid.AddComponent<MeshFilter>().sharedMesh=mesh;
            var render=solid.AddComponent<MeshRenderer>();
            render.sharedMaterials=Array.ConvertAll(plan.groups,g=>mats[g.material]);
            render.shadowCastingMode=ShadowCastingMode.Off;
            render.receiveShadows=false;
            mesh.UploadMeshData(true);

            var volume=gameObject.AddComponent<Volume>();
            volume.isGlobal=true;volume.priority=10;
            var profile=ScriptableObject.CreateInstance<VolumeProfile>();owned.Add(profile);
            volume.sharedProfile=profile;
            var bloom=profile.Add<Bloom>(true);
            bloom.threshold.Override(.73f);bloom.intensity.Override(.66f);bloom.scatter.Override(.65f);
            profile.Add<Vignette>(true).intensity.Override(.26f);

            reflected=new RenderTexture(Mathf.Clamp(Screen.width/2,384,960),Mathf.Clamp(Screen.height/2,224,540),24);
            reflected.Create();owned.Add(reflected);
            mirror=new GameObject("Marble reflection").AddComponent<Camera>();
            mirror.CopyFrom(main);mirror.depth=main.depth-1;
            mirror.targetTexture=reflected;mirror.allowMSAA=false;
            mirror.GetUniversalAdditionalCameraData().renderPostProcessing=false;
            Shader.SetGlobalTexture("_Reflected",reflected);
            SetLock(true);
            ApplyView();
        }

        static void SetLock(bool enabled)
        {
            Cursor.lockState=enabled?CursorLockMode.Locked:CursorLockMode.None;
            Cursor.visible=!enabled;
        }

        void Update()
        {
            var k=Keyboard.current;var m=Mouse.current;
            float dt=Mathf.Min(.08f,Time.deltaTime);
            if(k==null || m==null)return;
            if(k.escapeKey.wasPressedThisFrame)SetLock(false);
            if(m.leftButton.wasPressedThisFrame)SetLock(true);
            if(Cursor.lockState==CursorLockMode.Locked)
            {
                var move=m.delta.ReadValue();
                yaw+=move.x*.117f;
                pitch=Mathf.Clamp(pitch-move.y*.117f,-81,84);
            }
            yaw+=87*dt*((k.rightArrowKey.isPressed?1:0)-(k.leftArrowKey.isPressed?1:0));
            float x=(k.dKey.isPressed?1:0)-(k.aKey.isPressed?1:0);
            float z=(k.sKey.isPressed||k.downArrowKey.isPressed?1:0)-(k.wKey.isPressed||k.upArrowKey.isPressed?1:0);
            var dir=Quaternion.Euler(0,yaw,0)*new Vector3(x,0,-z).normalized;
            velocity=Vector2.Lerp(velocity,new Vector2(dir.x,-dir.z)*(k.shiftKey.isPressed?2.73f:1.79f),1-Mathf.Exp(-12*dt));
            Vector3 old=feet;plan.Slide(ref feet,velocity*dt);
            float step=Vector2.Distance(new Vector2(feet.x,feet.z),new Vector2(old.x,old.z));
            stepPhase+=step*4.85f;
            weight=Mathf.Lerp(weight,Mathf.Min(1,step/(dt*1.7f+.0001f)),1-Mathf.Exp(-9*dt));
            altitude=Mathf.Lerp(altitude,feet.y,1-Mathf.Exp(-23*dt));
            ApplyView();
        }

        void ApplyView()
        {
            float sway=.023f*weight*Mathf.Sin(stepPhase);
            var cameraPoint=new Vector3(feet.x,altitude+1.641f+.022f*weight*Mathf.Sin(stepPhase*2),-feet.z)+Quaternion.Euler(0,yaw,0)*Vector3.right*sway;
            float p=pitch-.126f*weight*Mathf.Sin(2*stepPhase-.69f);
            transform.SetPositionAndRotation(cameraPoint,Quaternion.Euler(p,yaw,sway*12));
            float plane=feet.z>17?-.9f:0;
            cameraPoint.y=2*plane-cameraPoint.y;
            mirror.transform.SetPositionAndRotation(cameraPoint,Quaternion.Euler(-p,yaw,-sway*12));
            mirror.aspect=main.aspect;
            Shader.SetGlobalFloat("_Waterline",plane);
        }

        void OnDestroy()
        {
            SetLock(false);
            if(mirror)Destroy(mirror.gameObject);
            foreach(var obj in owned)if(obj)Destroy(obj);
        }
    }
}
