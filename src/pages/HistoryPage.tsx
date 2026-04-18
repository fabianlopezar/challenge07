import React, { useCallback, useState } from "react";
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
  useIonViewWillEnter,
} from "@ionic/react";
import { loadRoutesFile, groupRoutesByDay } from "../services/routeStorage";
import type { SavedRoute } from "../types/challenge08";

const HistoryPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [byDay, setByDay] = useState<Map<string, SavedRoute[]>>(new Map());

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const db = await loadRoutesFile();
      setByDay(groupRoutesByDay(db.routes));
    } finally {
      setLoading(false);
    }
  }, []);

  useIonViewWillEnter(() => {
    void refresh();
  });

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/home" />
          </IonButtons>
          <IonTitle>Historial de rutas</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        {loading && <IonSpinner name="crescent" />}
        {!loading && byDay.size === 0 && <p>No hay rutas guardadas todavía.</p>}
        {!loading &&
          [...byDay.entries()].map(([day, routes]) => (
            <IonList key={day}>
              <IonListHeader>{day}</IonListHeader>
              {routes.map((r) => (
                <IonItem key={r.id} lines="full">
                  <IonLabel>
                    <h2>Ruta {r.id.slice(0, 8)}…</h2>
                    <p>
                      {new Date(r.startedAt).toLocaleTimeString()} →{" "}
                      {new Date(r.endedAt).toLocaleTimeString()}
                    </p>
                    <p>{r.points.length} puntos GPS</p>
                  </IonLabel>
                </IonItem>
              ))}
            </IonList>
          ))}
      </IonContent>
    </IonPage>
  );
};

export default HistoryPage;
