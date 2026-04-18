import React, { useEffect } from "react";
import {
  IonBackButton,
  IonBadge,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonChip,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToggle,
  IonToolbar,
} from "@ionic/react";
import { useChallenge08Tracking } from "../hooks/useChallenge08Tracking";
import { ensureNotifyPermission } from "../services/notify";

const GeolocationPage: React.FC = () => {
  const {
    position,
    error,
    getCurrentLocation,
    network,
    address,
    addressBusy,
    nearbyPlaces,
    nearbyBusy,
    loadNearby,
    autoMotion,
    setAutoMotion,
    isMoving,
    isTracking,
    routePointCount,
    startRoute,
    stopAndSaveRoute,
  } = useChallenge08Tracking();

  useEffect(() => {
    void ensureNotifyPermission();
  }, []);

  const offline = !network.connected;

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/home" />
          </IonButtons>
          <IonTitle>Reto 08 · Seguimiento</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding">
        <IonChip color={offline ? "danger" : "success"} style={{ marginBottom: 8 }}>
          <IonLabel>
            {offline
              ? "Sin conexión (modo offline)"
              : `Conectado · ${network.connectionType}`}
          </IonLabel>
        </IonChip>

        <IonCard>
          <IonCardHeader>
            <IonCardTitle>Red y dirección</IonCardTitle>
          </IonCardHeader>
          <IonCardContent>
            <p>
              Con reverse geocoding (OpenCage) cuando hay datos y clave{" "}
              <code>VITE_OPENCAGE_API_KEY</code>.
            </p>
            {addressBusy && <IonSpinner name="crescent" />}
            {address && !addressBusy && <p><strong>Dirección:</strong> {address}</p>}
            {!import.meta.env.VITE_OPENCAGE_API_KEY && (
              <IonNote color="warning">
                Sin API key no se puede obtener dirección ni lugares cercanos.
              </IonNote>
            )}
          </IonCardContent>
        </IonCard>

        <IonCard>
          <IonCardHeader>
            <IonCardTitle>Movimiento (Capacitor Motion)</IonCardTitle>
          </IonCardHeader>
          <IonCardContent>
            <IonItem lines="none">
              <IonLabel>Auto inicio / pausa por sensor</IonLabel>
              <IonToggle
                checked={autoMotion}
                onIonChange={(e) => setAutoMotion(e.detail.checked)}
              />
            </IonItem>
            <p>
              Estado sensor:{" "}
              <IonBadge color={isMoving ? "success" : "medium"}>
                {isMoving ? "En movimiento" : "Detenido"}
              </IonBadge>
            </p>
            <IonNote>
              Con el modo automático, el seguimiento arranca al detectar movimiento y se
              pausa tras unos segundos quieto.
            </IonNote>
          </IonCardContent>
        </IonCard>

        <IonButton expand="block" onClick={() => void getCurrentLocation()}>
          Obtener ubicación puntual
        </IonButton>
        <IonButton
          expand="block"
          color="success"
          disabled={isTracking}
          onClick={() => void startRoute()}
        >
          Iniciar seguimiento (manual)
        </IonButton>
        <IonButton
          expand="block"
          color="danger"
          disabled={!isTracking}
          onClick={() => void stopAndSaveRoute()}
        >
          Detener y guardar ruta
        </IonButton>

        {isTracking && (
          <p>
            <IonBadge color="tertiary">Puntos en ruta: {routePointCount}</IonBadge>
          </p>
        )}

        {error != null && (
          <p style={{ color: "var(--ion-color-danger)" }}>
            <strong>Error:</strong> {String((error as Error)?.message ?? error)}
          </p>
        )}

        {position && (
          <IonCard>
            <IonCardHeader>
              <IonCardTitle>Coordenadas actuales</IonCardTitle>
            </IonCardHeader>
            <IonCardContent>
              <p><strong>Latitud:</strong> {position.latitude}</p>
              <p><strong>Longitud:</strong> {position.longitude}</p>
            </IonCardContent>
          </IonCard>
        )}

        <IonCard>
          <IonCardHeader>
            <IonCardTitle>Lugares cercanos (OpenCage)</IonCardTitle>
          </IonCardHeader>
          <IonCardContent>
            <IonButton expand="block" fill="outline" onClick={() => void loadNearby()} disabled={!position || nearbyBusy}>
              {nearbyBusy ? "Cargando…" : "Actualizar lugares cercanos"}
            </IonButton>
            <IonList>
              {nearbyPlaces.map((p, i) => (
                <IonItem key={`${p.name}-${i}`}>
                  <IonLabel>
                    <h3>{p.name}</h3>
                    <p>{p.formatted}</p>
                    {p.category && <IonNote>{p.category}</IonNote>}
                  </IonLabel>
                </IonItem>
              ))}
            </IonList>
            {nearbyPlaces.length === 0 && !nearbyBusy && (
              <IonNote>Inicia el seguimiento o pulsa actualizar para cargar sugerencias.</IonNote>
            )}
          </IonCardContent>
        </IonCard>
      </IonContent>
    </IonPage>
  );
};

export default GeolocationPage;
