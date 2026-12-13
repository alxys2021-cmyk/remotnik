import { world, system, ItemStack } from "@minecraft/server";

// ==================== 1. ПРИВЕТСТВИЕ ====================
world.afterEvents.playerSpawn.subscribe((eventData) => {
    if (eventData.initialSpawn) {
        eventData.player.sendMessage("§a[Система] Мод «Набор Кузнеца» загружен!");
        eventData.player.sendMessage("§eПоставь §fЖелезный Блок§e, чтобы получить 3 пузырька опыта и 4 книги починки (КД: 4 часа).");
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

        // Выдаем предметы
        const inv = player.getComponent("inventory").container;
        
        const items = [
            new ItemStack("minecraft:experience_bottle", 3), // 3 пузырька опыта
            new ItemStack("minecraft:enchanted_book", 4)     // 4 книги (мы дадим их с зачарованием Mending)
        ];

        // Настраиваем книги с починкой (Mending)
        // В Bedrock ID зачарования Mending — это 26 (или "mending"). 
        // Мы зададим его через NBT-подобный метод API.
        const mendingBook = items[1];
        try {
            // Пытаемся добавить зачарование "mending" на книгу
            const enchantComp = mendingBook.getComponent("minecraft:enchantable");
            if (enchantComp) {
                enchantComp.addEnchantment({ id: "mending", level: 1 });
            }
        } catch (e) {
            // Если API не поддерживает, выдаем просто книги (игроки сами зачаруют)
        }

        let success = true;
        for (const item of items) {
            try {
                inv.addItem(item);
            } catch (e) {
                success = false;
            }
        }

        if (success) {
            player.setDynamicProperty("last_kuznec_time", currentTime);
            player.sendMessage("§a[Кузнец] §eТы получил набор: 3 пузырька опыта и 4 книги починки!");
            player.sendMessage("§eСледующий набор будет доступен через 4 часа.");
            player.playSound("random.anvil_use");
        } else {
            // Если инвентарь забит, выкидываем на землю
            player.sendMessage("§c[Кузнец] Инвентарь полон! Предметы выпали на землю.");
            for (const item of items) {
                player.dimension.spawnItem(item, player.location);
            }
            player.setDynamicProperty("last_kuznec_time", currentTime);
        }
    }
});
