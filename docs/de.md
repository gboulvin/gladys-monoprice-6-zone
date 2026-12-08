# Monoprice 6-zone

Steuern Sie einen Monoprice-6-Zonen-Verstärker (und kompatible Modelle) aus Gladys: Ein/Aus, Quelle, Lautstärke und Mute für jede der sechs Zonen.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Monoprice 6-zone** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Der Verstärker hat einen seriellen RS-232-Port (9600 Baud, 8N1). Ein Container kann keinen seriellen Port nutzen: Schließen Sie den Verstärker an einen **Seriell-Netzwerk-Konverter** an (USR-TCP232, ser2net auf einem Raspberry Pi, ein ESP...), eingestellt auf 9600 Baud, 8N1, TCP-Servermodus. Dann im Tab **Konfiguration**:

- **Adresse des Konverters** und **TCP-Port**: wo der Konverter lauscht (standardmäßig Port 4999).
- **Namen der Quellen**: optional, die Namen der sechs Eingänge.
- **Aktualisierungsintervall**: wie oft die Zonen gelesen werden (mindestens eine Minute).
- Mit **Verbindung testen** prüfen Sie, ob der Verstärker antwortet.

## Verwendung

Sechs Geräte, **Monoprice Zone 1** bis **Zone 6**, erscheinen im Entdeckungsbildschirm. Jedes hat die Steuerungen **Power**, **Volume** (0 bis 100 %), **Mute** und **Source**. Änderungen über Wandpanels oder am Verstärker werden beim nächsten Lesen übernommen.

## Szenen und Dashboards

**Auslöser**: _Zone ein- oder ausgeschaltet_ und _Quelle einer Zone geändert_, filterbar nach Zone, Zustand oder Quelle. Sie werden ausgelöst, wenn zwischen zwei Lesevorgängen eine Änderung auffällt, nicht bei Ihren eigenen Befehlen.

**Aktionen**: _Quelle einer Zone wählen_, _Lautstärke einer Zone einstellen_, _Eine Zone ein- oder ausschalten_ und _Alle Zonen ausschalten_.

**Widget**: _Verstärkerzonen_ zeigt Zustand, Quelle und Lautstärke der sechs Zonen, mit einer Alles-aus-Taste.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder öffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-monoprice-6-zone/issues).
