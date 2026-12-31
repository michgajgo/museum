Shader "Museum/Scanned surfaces"
{
    Properties
    {
        _Pigment("Surface",2D)="white" {}
        _Normal("Normal",2D)="gray" {}
        _Irradiance("Baked light",2D)="white" {}
        _Print("Print",2D)="white" {}
        _Dye("Dye",Vector)=(1,1,1,0)
        _Info("Response",Vector)=(0,0,0,0)
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" "Queue"="Geometry" }
        Pass
        {
            Tags { "LightMode"="SRPDefaultUnlit" }
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma target 3.5
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            CBUFFER_START(UnityPerMaterial)
            float4 _Dye;
            float4 _Info;
            CBUFFER_END
            float _Waterline;
            TEXTURE2D(_Pigment); SAMPLER(sampler_Pigment);
            TEXTURE2D(_Normal); SAMPLER(sampler_Normal);
            TEXTURE2D(_Irradiance); SAMPLER(sampler_Irradiance);
            TEXTURE2D(_Print); SAMPLER(sampler_Print);
            TEXTURE2D(_Reflected); SAMPLER(sampler_Reflected);
            struct In { float3 pos:POSITION; float3 normal:NORMAL; float4 light:COLOR; float2 tex:TEXCOORD0; float2 bake:TEXCOORD1; };
            struct Out {
                float4 pos:SV_POSITION;
                float3 world:TEXCOORD0;
                float3 normal:TEXCOORD1;
                float4 coord:TEXCOORD2;
                float3 light:TEXCOORD3;
                float4 screen:TEXCOORD4;
            };
            Out Vert(In v) {
                Out o;
                o.world=TransformObjectToWorld(v.pos);
                o.pos=TransformWorldToHClip(o.world);
                o.screen=ComputeScreenPos(o.pos);
                o.normal=TransformObjectToWorldNormal(v.normal);
                o.coord=float4(v.tex.x,1-v.tex.y,v.bake.x,1-v.bake.y);
                o.light=v.light.rgb*3.1875;
                return o;
            }
            float band(float d,float w) {return 1-smoothstep(w,w+.008,abs(d));}
            half4 Frag(Out i):SV_Target {
                bool reflection=_WorldSpaceCameraPos.y<_Waterline;
                if(reflection)clip(i.world.y-_Waterline-.004);
                float3 eye=_WorldSpaceCameraPos-i.world;
                float3 view=normalize(eye);
                float3 base=SAMPLE_TEXTURE2D(_Pigment,sampler_Pigment,i.coord.xy).rgb*_Dye.rgb;
                float3 bump=(SAMPLE_TEXTURE2D(_Normal,sampler_Normal,i.coord.xy).xyz*2-1)*_Info.z;
                float3 n=normalize(i.normal);
                float3 illum=i.coord.z>0?SAMPLE_TEXTURE2D(_Irradiance,sampler_Irradiance,i.coord.zw).rgb*3.1875:i.light;
                float edge=pow(saturate(1-dot(n,view)),3);
                if(_Info.x>.5 && _Info.x<1.5){
                    float2 q=float2(i.world.x,-i.world.z-9.10);
                    float2 a=abs(q), d=abs(frac(q*.77+.5)-.5);
                    float m=max(d.x,d.y),s=max(a.x,a.y);
                    base*=1-.56*smoothstep(.49,.5,m);
                    if(s>2.39)base*=lerp(1,float3(.51,.4,.29),saturate(band(m-.382,.012)+band(m-.413,.004)+band(length(d)-.108,.012)));
                    else base*=1-.71*saturate(band(s-2.28,.047)+band(s-2.18,.018)+band(length(q)-1.43,.042));
                    if(length(q)<1.28) {
                        float2 label=(q/2.56+.5)*.249+.0005;label.y=1-label.y;
                        base*=SAMPLE_TEXTURE2D(_Print,sampler_Print,label).rgb*1.51;
                    }
                }
                float3 col=base*illum*(1+.106*bump.x+.129*bump.y);
                col+=_Dye.w*edge*.042;
                if(_Info.y>0)col=base*_Info.y;
                if(!reflection && _Info.x>.5 && abs(i.world.y-_Waterline)<.025) {
                    float2 uv=i.screen.xy/i.screen.w;
                    uv.y=1-uv.y;
                    float3 reflected=SAMPLE_TEXTURE2D(_Reflected,sampler_Reflected,uv+bump.xy*.008).rgb;
                    col=lerp(col,sqrt(max(0,reflected)),saturate(.24+.48*edge+(_Info.x-1)*.13));
                }
                float dist=length(eye);
                col=lerp(col,float3(.115,.151,.17),1-exp(-.00078*dist*dist-.006*dist));
                return half4(pow(max(col*1.09-.01,.0001),2.2),1);
            }
            ENDHLSL
        }
    }
}
