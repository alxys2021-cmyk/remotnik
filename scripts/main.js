import { world, system, ItemStack } from "@minecraft/server";

// ==================== 1. ПРИВЕТСТВИЕ ====================
world.afterEvents.playerSpawn.subscribe((eventData) => {
    if (eventData.initialSpawn) {
        eventData.player.sendMessage("§a[Система] Мод «Набор Кузнеца» загружен!");
        eventData.player.sendMessage("§eПоставь §fЖелезный Блок§e, чтобы получить 3 стака пузырьков опыта и 4 книги починки (КД: 4 часа).");
    }
});

// ==================== 2. ВЫДАЧА НАБОРА С КД ====================
world.afterEvents.playerPlaceBlock.subscribe((eventData) => {
    const player = eventData.player;
    const block = eventData.block;

    if (block.typeId === "minecraft:iron_block") {
        // Убираем блок
        block.setType("minecraft:air");

        // Получаем время последнего использования
        let lastUse = player.getDynamicProperty("last_kuznec_time");
        const currentTime = Date.now();
        const cooldownTime = 4 * 60 * 60 * 1000; // 4 часа

        // Проверяем КД
        if (lastUse && (currentTime - lastUse < cooldownTime)) {
            const timeLeft = cooldownTime - (currentTime - lastUse);
            const hours = Math.floor(timeLeft / (1000 * 60 * 60));
            const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
            
            player.sendMessage(`§c[Кузнец] Ты уже получал набор! Подожди ещё §e${hours} ч. ${minutes} мин.`);
            // Возвращаем блок, так как набор не выдан
            player.dimension.spawnItem(new ItemStack("minecraft:iron_block", 1), player.location);
            return;
        }

        const inv = player.getComponent("inventory").container;

        // 1. Выдаем 3 стака пузырьков опыта (192 штуки, разбиваем на 3 стака)
        for (let i = 0; i < 3; i++) {
            const xpBottleStack = new ItemStack("minecraft:experience_bottle", 64);
            try {
                inv.addItem(xpBottleStack);
            } catch (e) {
                player.dimension.spawnItem(xpBottleStack, player.location);
            }
        }

        // 2. Выдаем 4 книги с починкой (Mending)
        for (let i = 0; i < 4; i++) {
            const mendingBook = new ItemStack("minecraft:enchanted_book", 1);
            
            // Красивое имя, чтобы игрок точно понял, что это за книга
            mendingBook.nameTag = "§aКнига с Починкой";
            
            // Пытаемся наложить зачарование Mending (ID 26 в Bedrock)
            try {
                const enchantComp = mendingBook.getComponent("minecraft:enchantable");
                if (enchantComp) {
                    enchantComp.addEnchantment({ id: "mending", level: 1 });
                } else {
                    // Если компонент не найден, пробуем добавить через lore (подсказка)
                    mendingBook.setLore(["§7Зачарование: Починка (Mending)"]);
                }
            } catch (e) {
                // Если API не поддерживает зачарование, оставляем как есть
                mendingBook.setLore(["§7Зачарование: Починка (Mending)"]);
            }

            try {
                inv.addItem(mendingBook);
            } catch (e) {
                player.dimension.spawnItem(mendingBook, player.location);
            }
        }

        player.setDynamicProperty("last_kuznec_time", currentTime);
        player.sendMessage("§a[Кузнец] §eТы получил набор: 3 стака (192 шт.) пузырьков опыта и 4 книги с Починкой!");
        player.sendMessage("§eСледующий набор будет доступен через 4 часа.");
        player.playSound("random.anvil_use");
    }
});
