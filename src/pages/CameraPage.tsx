import React from "react";
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from "@ionic/react";
import { useCamera } from "../hooks/useCamera";

const CameraPage: React.FC = () => {
  const { photo, takePhoto, takeWatermarkedPhoto, busy } = useCamera();

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/home" />
          </IonButtons>
          <IonTitle>Cámara</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding">
        <IonButton expand="block" onClick={() => void takePhoto()} disabled={busy}>
          Tomar foto
        </IonButton>
        <IonButton
          expand="block"
          color="tertiary"
          onClick={() => void takeWatermarkedPhoto()}
          disabled={busy}
        >
          Foto con GPS y fecha (marca de agua)
        </IonButton>
        {busy && <IonSpinner name="crescent" className="ion-margin-top" />}
        {photo && (
          <div style={{ marginTop: "20px", textAlign: "center" }}>
            <img src={photo} alt="Captura" style={{ width: "100%", borderRadius: "8px" }} />
          </div>
        )}
      </IonContent>
    </IonPage>
  );
};

export default CameraPage;
