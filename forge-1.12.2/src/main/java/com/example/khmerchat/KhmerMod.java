package com.example.khmerchat;

import net.minecraft.client.Minecraft;
import net.minecraft.client.resources.IReloadableResourceManager;
import net.minecraft.util.ResourceLocation;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.common.event.FMLInitializationEvent;

@Mod(modid = "khmerchat", name = "Khmer Chat Font", version = "1.0.0",
        clientSideOnly = true, acceptedMinecraftVersions = "[1.12.2]")
public class KhmerMod {
    @Mod.EventHandler
    public void init(FMLInitializationEvent event) {
        Minecraft mc = Minecraft.getMinecraft();
        KhmerShaper.load();
        KhmerFontRenderer font = new KhmerFontRenderer(mc.gameSettings,
                new ResourceLocation("textures/font/ascii.png"), mc.renderEngine);
        if (mc.gameSettings.language != null) {
            font.setUnicodeFlag(mc.isUnicode());
            font.setBidiFlag(mc.getLanguageManager().isCurrentLanguageBidirectional());
        }
        ((IReloadableResourceManager) mc.getResourceManager()).registerReloadListener(font);
        mc.fontRenderer = font;
    }
}
