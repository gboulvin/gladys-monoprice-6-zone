# Monoprice 6-zone

Controle un amplificador Monoprice de 6 zonas (y modelos compatibles) desde Gladys: encendido, fuente, volumen y mute de cada una de las seis zonas.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Monoprice 6-zone** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

El amplificador tiene un puerto serie RS-232 (9600 baudios, 8N1). Un contenedor no puede usar un puerto serie: conecte el amplificador a un **conversor serie-red** (USR-TCP232, ser2net en una Raspberry Pi, un ESP...) configurado a 9600 baudios, 8N1, en modo servidor TCP. Después, en la pestaña **Configuración**:

- **Dirección del conversor** y **puerto TCP**: donde escucha el conversor (puerto 4999 por defecto).
- **Nombres de las fuentes**: opcional, los nombres de las seis entradas.
- **Intervalo de actualización**: frecuencia de lectura de las zonas (mínimo un minuto).
- **Probar la conexión** comprueba que el amplificador responde.

## Uso

Seis dispositivos, **Monoprice Zone 1** a **Zone 6**, se ofrecen en la pantalla de descubrimiento. Cada uno tiene los controles **Power**, **Volume** (0 a 100 %), **Mute** y **Source**. Los cambios hechos desde los teclados de pared o el amplificador se recogen en la siguiente lectura.

## Escenas y paneles

**Disparadores**: _Zona encendida o apagada_ y _Fuente de una zona cambiada_, filtrables por zona, estado o fuente. Se activan cuando se ve un cambio entre dos lecturas, no por sus propias órdenes.

**Acciones**: _Elegir la fuente de una zona_, _Ajustar el volumen de una zona_, _Encender o apagar una zona_ y _Apagar todas las zonas_.

**Widget**: _Zonas del amplificador_ muestra el estado, la fuente y el volumen de las seis zonas, con un botón para apagar todo.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-monoprice-6-zone/issues).
