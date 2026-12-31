#include "MuseumMode.h"
#include "Camera/CameraComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/Texture2D.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "ImageUtils.h"
#include "HAL/PlatformProcess.h"
#include "InputCoreTypes.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/Compression.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Modules/ModuleManager.h"
#include "ProceduralMeshComponent.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/MemoryReader.h"

IMPLEMENT_PRIMARY_GAME_MODULE(FDefaultGameModuleImpl, Museum, "Museum");

AMuseumMode::AMuseumMode()
{
    DefaultPawnClass = nullptr;
    HUDClass = nullptr;
}
void AMuseumMode::BeginPlay()
{
    Super::BeginPlay();
    if (auto* PC = GetWorld()->GetFirstPlayerController())
    {
        auto* Visitor=GetWorld()->SpawnActor<AMuseumVisitor>();
        PC->Possess(Visitor);
        PC->SetViewTarget(Visitor);
        PC->SetInputMode(FInputModeGameOnly());
        PC->bShowMouseCursor=false;
    }
}

AMuseumVisitor::AMuseumVisitor()
{
    PrimaryActorTick.bCanEverTick=true;
    Station=CreateDefaultSubobject<UProceduralMeshComponent>(TEXT("Station"));
    SetRootComponent(Station);
    Station->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Station->SetCastShadow(false);
    Eye=CreateDefaultSubobject<UCameraComponent>(TEXT("Eye"));
    Eye->SetupAttachment(Station);
    Eye->SetFieldOfView(93.f);
    Eye->PostProcessSettings.bOverride_BloomIntensity=true;
    Eye->PostProcessSettings.BloomIntensity=.35f;
    Eye->PostProcessSettings.bOverride_VignetteIntensity=true;
    Eye->PostProcessSettings.VignetteIntensity=.32f;
}
void AMuseumVisitor::BeginPlay()
{
    Super::BeginPlay();
    Eye->SetRelativeLocation(FVector(-1312.9,0,164.1));
    if (!LoadHall())
    {
        UE_LOG(LogTemp,Error,TEXT("Museum: check the Hall directory and /Game/Station/M_Hall material."));
    }
}

bool AMuseumVisitor::LoadHall()
{
    FString Directory=FPaths::Combine(FPlatformProcess::BaseDir(),TEXT("Hall"));
    if(!FPaths::FileExists(Directory/TEXT("station.json")))
        Directory=FPaths::ConvertRelativePathToFull(FPaths::ProjectDir(),TEXT("../Museum/Assets/StreamingAssets/Hall"));
    FString Json;
    TArray<uint8> Zip,Bytes;
    TSharedPtr<FJsonObject> Doc;
    if(!FFileHelper::LoadFileToString(Json,*(Directory/TEXT("station.json"))) ||
       !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Json),Doc) ||
       !FFileHelper::LoadFileToArray(Zip,*(Directory/TEXT("station.bin.gz"))) || Zip.Num()<18) return false;
    uint32 Size=0;
    FMemory::Memcpy(&Size,Zip.GetData()+Zip.Num()-4,4);
    if(Size<8 || Size>128*1024*1024)return false;
    Bytes.SetNumUninitialized(Size);
    if(!FCompression::UncompressMemory(NAME_Gzip,Bytes.GetData(),Size,Zip.GetData(),Zip.Num())) return false;
    FMemoryReader Reader(Bytes);
    int32 NV=0, NI=0;
    Reader<<NV<<NI;
    if(NV<=0 || NI<=0 || 8LL+20LL*NV+4LL*NI!=Size)return false;

    auto ReadRows=[&](const TCHAR* Key,TArray<float>& Out){
        for(const auto& Row:Doc->GetArrayField(Key))
            for(const auto& N:Row->AsArray())Out.Add(float(N->AsNumber()));
    };
    ReadRows(TEXT("solids"),Solids);
    ReadRows(TEXT("slopes"),Slopes);
    if(Solids.Num()%8 || Slopes.Num()%6)return false;
    TArray<FVector> V,N;
    TArray<FVector2D> UV,Atlas;
    TArray<FLinearColor> Lit;
    for(int32 I=0;I<NV;I++)
    {
        int16 X,Y,Z,U,W;
        int8 A,B,C;
        uint8 R,G,L;
        uint16 S,T;
        Reader<<X<<Y<<Z;
        Reader.Serialize(&A,1);Reader.Serialize(&B,1);Reader.Serialize(&C,1);
        Reader<<R<<G<<L<<U<<W<<S<<T;
        V.Add(FVector(-Z,X,Y)*.1);
        N.Add(FVector(-C,A,B).GetSafeNormal());
        UV.Add(FVector2D(U,W)/512.);
        Atlas.Add(FVector2D(S,T)/65535.);
        Lit.Add(FLinearColor::FromSRGBColor(FColor(R,G,L,S?255:0)));
    }
    TArray<int32> Index;
    Index.SetNumUninitialized(NI);
    Reader.Serialize(Index.GetData(),NI*4);
    auto* Base=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Station/M_Hall.M_Hall"));
    if(!Base || Reader.IsError())return false;
    TMap<FString,UTexture2D*> Textures;
    auto Texture=[&](FString Name)->UTexture2D*{
        if(auto* T=Textures.Find(Name))return *T;
        auto* Image=Name.IsEmpty()?LoadObject<UTexture2D>(nullptr,TEXT("/Engine/EngineResources/WhiteSquareTexture.WhiteSquareTexture")):
            FImageUtils::ImportFileAsTexture2D(Directory/(Name+TEXT(".jpg")));
        Textures.Add(Name,Image);
        return Image;
    };
    TArray<UMaterialInstanceDynamic*> Materials;
    for(const auto& Value:Doc->GetArrayField(TEXT("types")))
    {
        auto Item=Value->AsObject();
        const auto& Dye=Item->GetArrayField(TEXT("color"));
        auto* Instance=UMaterialInstanceDynamic::Create(Base,this);
        auto Channel=[&](int32 I){return FMath::Pow(float(Dye[I]->AsNumber())*3.1875f,2.2f);};
        Instance->SetVectorParameterValue(TEXT("Tint"),FLinearColor(Channel(0),Channel(1),Channel(2)));
        float Glow=FMath::Pow(float(Item->GetNumberField(TEXT("emit")))/3.1875f,2.2f);
        Instance->SetVectorParameterValue(TEXT("Glow"),FLinearColor(Glow,Glow,Glow));
        Instance->SetTextureParameterValue(TEXT("Pigment"),Texture(Item->GetStringField(TEXT("map"))));
        Instance->SetTextureParameterValue(TEXT("Lightmap"),Texture(TEXT("light")));
        Materials.Add(Instance);
    }
    int32 Section=0;
    for(const auto& Entry:Doc->GetArrayField(TEXT("groups")))
    {
        const auto G=Entry->AsObject();
        int32 From=G->GetIntegerField(TEXT("start")), Count=G->GetIntegerField(TEXT("count"));
        if(From<0 || Count<0 || From>NI-Count)return false;
        TMap<int32,int32> Remap;
        TArray<FVector> P,Normals;
        TArray<FVector2D> U0,U1;
        TArray<FLinearColor> Colors;
        TArray<int32> Indices;
        for(int32 I=From;I<From+Count;I++)
        {
            int32 J=Index[I];
            if(!V.IsValidIndex(J))return false;
            if(int32* Existing=Remap.Find(J)){Indices.Add(*Existing);continue;}
            Remap.Add(J,P.Num());
            Indices.Add(P.Add(V[J]));
            Normals.Add(N[J]);U0.Add(UV[J]);U1.Add(Atlas[J]);Colors.Add(Lit[J]);
        }
        int32 Slot=G->GetIntegerField(TEXT("material"));
        if(!Materials.IsValidIndex(Slot))return false;
        Station->CreateMeshSection_LinearColor(Section,P,Indices,Normals,U0,U1,{}, {},Colors,{},false,false);
        Station->SetMaterial(Section++,Materials[Slot]);
    }
    return true;
}

float AMuseumVisitor::Height(float X,float Z) const
{
    float H=-1.e5f;
    for(int I=0;I<Slopes.Num();I+=6){
        float T=(Z-Slopes[I+2])/(Slopes[I+3]-Slopes[I+2]);
        if(T<0 || T>1 || FMath::Abs(X-Slopes[I])>Slopes[I+1])continue;
        float Y=FMath::Lerp(Slopes[I+4],Slopes[I+5],T);
        if(Y<=Feet.Y+.24)H=FMath::Max(H,Y);
    }
    return H;
}

void AMuseumVisitor::Move(float X,float Z)
{
    float H=Height(X,Z);
    if(H<Feet.Y-.27)return;
    for(int I=0;I<Solids.Num();I+=8){
        if(H+.12f>=Solids[I+5] || H+1.76f<=Solids[I+4])continue;
        float C=Solids[I+6],S=Solids[I+7],A=X-Solids[I],B=Z-Solids[I+1];
        float U=A*C-B*S,V=A*S+B*C;
        U-=FMath::Clamp(U,-Solids[I+2],Solids[I+2]);V-=FMath::Clamp(V,-Solids[I+3],Solids[I+3]);
        float D=FMath::Sqrt(U*U+V*V);
        if(D<.236f&&D>.0001f){
            float Push=.236f/D-1;
            X+=(U*C+V*S)*Push;Z+=(V*C-U*S)*Push;
        }
    }
    H=Height(X,Z);
    if(H>=Feet.Y-.27)Feet=FVector(X,H,Z);
}

void AMuseumVisitor::Tick(float Delta)
{
    Super::Tick(Delta);
    auto* PC=Cast<APlayerController>(GetController());
    if(!PC)return;
    float DT=FMath::Min(.08f,Delta),DX=0,DY=0;
    PC->GetInputMouseDelta(DX,DY);
    Yaw+=DX*.117f;Pitch=FMath::Clamp(Pitch+DY*.117f,-84.f,81.f);
    auto Key=[&](FKey K){return PC->IsInputKeyDown(K)?1.f:0.f;};
    auto Input=FVector2D(Key(EKeys::D)-Key(EKeys::A),Key(EKeys::S)-Key(EKeys::W)).GetSafeNormal();
    FVector2D Target=Input.GetRotated(Yaw)*(Key(EKeys::LeftShift)>0?2.73:1.79);
    Velocity+=(Target-Velocity)*(1-FMath::Exp(-12*DT));
    auto Start=Feet;
    for(int I=0;I<4;I++)Move(Feet.X+Velocity.X*DT/4,Feet.Z+Velocity.Y*DT/4);
    float Step=FVector::Distance(Start,Feet);
    Phase+=Step*4.85f;
    Amount+=(FMath::Min(1.f,Step/(DT*1.7f+.0001f))-Amount)*(1-FMath::Exp(-9*DT));
    Altitude+=(Feet.Y-Altitude)*(1-FMath::Exp(-23*DT));
    Eye->SetRelativeLocation(FVector(-Feet.Z,Feet.X,Altitude+1.641+.022*Amount*FMath::Sin(2*Phase))*100.);
    Eye->SetRelativeRotation(FRotator(Pitch,Yaw,-.27*Amount*FMath::Sin(Phase)));
}
