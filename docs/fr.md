# Monoprice 6-zone

Pilotez un ampli Monoprice 6 zones (et ses clones) depuis Gladys : marche/arrêt, source, volume et mute pour chacune des six zones.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Monoprice 6-zone** et cliquez sur **Installer**.
3. Attendez que le conteneur démarre : l'intégration apparaît dans la liste.

## Configuration

L'ampli a un port série RS-232 (9600 bauds, 8N1). Un conteneur ne peut pas utiliser un port série : branchez l'ampli à un **convertisseur série-réseau** (USR-TCP232, ser2net sur un Raspberry Pi, un ESP...) réglé en 9600 bauds, 8N1, en mode serveur TCP. Puis, dans l'onglet **Configuration** :

- **Adresse du convertisseur** et **port TCP** : là où le convertisseur écoute (port 4999 par défaut).
- **Noms des sources** : facultatif, les noms des six entrées.
- **Intervalle de rafraîchissement** : fréquence de lecture des zones (une minute minimum).
- Le bouton **Tester la connexion** vérifie que l'ampli répond.

## Utilisation

Six appareils, **Monoprice Zone 1** à **Zone 6**, sont proposés dans l'écran de découverte. Chacun a les commandes **Power**, **Volume** (0 à 100 %), **Mute** et **Source**. Les changements faits depuis les claviers muraux ou l'ampli sont repris à la lecture suivante.

## Scènes et tableaux de bord

**Déclencheurs** : _Zone allumée ou éteinte_ et _Source d'une zone changée_, filtrables par zone, état ou source. Ils partent quand un changement est vu entre deux lectures, pas pour vos propres commandes.

**Actions** : _Choisir la source d'une zone_, _Régler le volume d'une zone_, _Allumer ou éteindre une zone_ et _Éteindre toutes les zones_.

**Widget** : _Zones de l'ampli_ montre l'état, la source et le volume des six zones, avec un bouton pour tout éteindre.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-monoprice-6-zone/issues).
