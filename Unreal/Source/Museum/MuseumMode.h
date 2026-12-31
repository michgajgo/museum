#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/Pawn.h"
#include "MuseumMode.generated.h"

UCLASS()
class AMuseumMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AMuseumMode();
    virtual void BeginPlay() override;
};

UCLASS()
class AMuseumVisitor : public APawn
{
    GENERATED_BODY()
public:
    AMuseumVisitor();
    virtual void BeginPlay() override;
    virtual void Tick(float Delta) override;
private:
    UPROPERTY() TObjectPtr<class UProceduralMeshComponent> Station;
    UPROPERTY() TObjectPtr<class UCameraComponent> Eye;
    TArray<float> Solids, Slopes;
    FVector Feet=FVector(0,0,13.129);
    FVector2D Velocity=FVector2D::ZeroVector;
    float Yaw=0, Pitch=-2.29f, Phase=0, Altitude=0, Amount=0;
    float Height(float X,float Z) const;
    void Move(float X,float Z);
    bool LoadHall();
};
