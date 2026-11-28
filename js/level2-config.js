// ==========================================
// CONFIGURACIÓN NIVEL 2 — ROAD FIGHTER AÉREO (js/level2-config.js)
// ==========================================
if (!window._level2ConfigSingleton) {
    window._level2ConfigSingleton = true;

    window.LEVEL2_CONFIG = {
        enabled: true,
        maxConsecutiveLosses: 3,

        // Recursos externos personalizables (dejá '' para usar dibujo de respaldo)
        assets: {
            playerSrc: 'assets/chata.png',
            enemiesSrc: ['', '', ''],
            roadSrc: '',
            grassSrc: '',
            signEveryPx: 1000,
            signSrcs: ['', '', '', ''],
            signLabels: [
                'TRAMO 1000 PX',
                'TRAMO 2000 PX',
                'TRAMO 3000 PX',
                'TRAMO 4000 PX'
            ]
        },

        // Autoajuste proporcional cuando un recurso externo es pequeño
        sprites: {
            autoFitSmall: true,
            scaleBoost: 1.3,
            maxWidthRatio: 1.5,
            maxHeightRatio: 1.4
        },

        // Pista, velocidad, energía y colisiones
        road: {
            lanes: 4,
            roadWidthRatio: 0.56,
            maxRoadWidth: 440,
            targetDistance: 4500,
            baseSpeed: 420,
            boostSpeed: 640,
            lateralSpeed: 360,
            maxEnergy: 100,
            energyDrainPerSec: 4.0,
            hitEnergyPenalty: 25,
            pickupEnergyBonus: 26,
            invulnDuration: 1.05
        },

        // 3 tipos de enemigos con distintos movimientos laterales
        enemies: {
            spawnIntervalMin: 0.45,
            spawnIntervalMax: 0.95,
            type1Zigzag: {
                amplitude: 28,
                frequency: 3.6,
                speedFactor: 0.52
            },
            type2LaneShift: {
                lateralSpeed: 135,
                shiftChancePerSec: 1.35,
                speedFactor: 0.62
            },
            type3WidePatrol: {
                lateralSpeed: 120,
                speedFactor: 0.46
            }
        },

        // Retorno al menú principal (#main-menu-screen / showMainMenu)
        menu: {
            functionNames: [
                'showMainMenu',
                'returnToMenu',
                'goToMenu',
                'backToMenu',
                'resetToMenu',
                'showStartScreen',
                'openMenu',
                'showMenu'
            ],
            selectors: [
                '#main-menu-screen',
                '#start-screen',
                '.start-screen',
                '#menu-screen',
                '.menu-screen',
                '#main-menu',
                '.main-menu'
            ],
            autoReturnDelayMs: 2200,
            reloadIfMenuNotFound: false
        }
    };
}
