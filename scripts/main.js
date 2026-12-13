import { world, system, ItemStack } from "@minecraft/server";

// ==================== 1. ПРИВЕТСТВИЕ ====================
world.afterEvents.playerSpawn.subscribe((eventData) => {
    if (eventData.initialSpawn) {
        eventData.player.sendMessage("§a[Система] Мод «Ремонтник» загружен!");
        eventData.player.sendMessage("§eПоставь §fЖелезный Блок§e, чтобы восстановить 50% прочности инструментов и брони.");
    }
});

// ==================== 2. РЕМОНТ ПРИ ПОСТАНОВКЕ ЖЕЛЕЗНОГО БЛОКА ====================
world.afterEvents.playerPlaceBlock.subscribe((eventData) => {
    const player = eventData.player;
    const block = eventData.block;

    // Проверяем, что поставлен именно Железный Блок
    if (block.typeId === "minecraft:iron_block") {
        // Убираем блок
        block.setType("minecraft:air");
        
        const inv = player.getComponent("inventory").container;
        let repairedItems = []; // Сюда будем записывать починенные предметы

        // Проходимся по всему инвентарю
        for (let i = 0; i < inv.size; i++) {
            const item = inv.getItem(i);
            if (!item) continue;

            // Проверяем, есть ли у предмета компонент прочности (инструменты, броня, лук, щит)
            const durabilityComp = item.getComponent("minecraft:durability");
            
            if (durabilityComp && durabilityComp.damage > 0) {
                // Вычисляем половину от максимальной прочности
                const maxDurability = durabilityComp.maxDurability;
                const halfMax = Math.floor(maxDurability / 2);

                // Восстанавливаем половину МАКСИМАЛЬНОЙ прочности (уменьшаем урон)
                let newDamage = durabilityComp.damage - halfMax;
                if (newDamage < 0) newDamage = 0;
                
                const actualRepair = durabilityComp.damage - newDamage; // Сколько реально починили

                // Применяем изменения
                durabilityComp.damage = newDamage;
                item.setComponent("minecraft:durability", durabilityComp);
                inv.setItem(i, item);

                // Форматируем название предмета (убираем "minecraft:" и делаем красиво)
                let itemName = item.typeId.replace("minecraft:", "").replace(/_/g, " ");
                
                // Записываем в список
                repairedItems.push(`§b${itemName} §7(восстановлено: §a+${actualRepair}§7)`);
            }
        }

        // Если что-то починили - выводим красивое сообщение
        if (repairedItems.length > 0) {
            player.sendMessage("§6=====================================");
            player.sendMessage("§a[Ремонтник] §eТы починил следующие предметы:");
            for (const repairMsg of repairedItems) {
                player.sendMessage(` - ${repairMsg}`);
            }
            player.sendMessage("§6=====================================");
            player.playSound("random.anvil_use"); // Звук наковальни
        } else {
            player.sendMessage("§c[Ремонтник] У тебя нет поврежденных инструментов или брони!");
        }
    }
});
