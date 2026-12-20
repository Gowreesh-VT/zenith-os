package com.zenithos.home;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.util.List;

import org.junit.Test;

/** Zenith OS wallpaper sets: a picture's cut-out and lock screen sit next to it and are never offered alone. */
public class WallpaperSetTest {
    private static File file(File dir, String name) throws IOException {
        File f = new File(dir, name);
        try (FileOutputStream out = new FileOutputStream(f)) {
            out.write(1);
        }
        return f;
    }

    @Test
    public void companionsAreLeftOutOfTheCollection() throws IOException {
        File dir = Files.createTempDirectory("walls").toFile();
        file(dir, "temple.jpg");
        file(dir, "temple_fg.png");
        file(dir, "temple_lock.jpg");
        file(dir, "temple_lock_fg.png");
        file(dir, "shore.jpg");
        List<File> images = WallpaperRotation.images(dir);
        assertEquals(2, images.size());
        assertEquals("shore.jpg", images.get(0).getName());
        assertEquals("temple.jpg", images.get(1).getName());
    }

    @Test
    public void aPictureFindsItsOwnCompanions() throws IOException {
        File dir = Files.createTempDirectory("walls").toFile();
        File temple = file(dir, "temple.jpg");
        file(dir, "temple_fg.png");
        file(dir, "temple_lock.jpg");
        File shore = file(dir, "shore.jpg");
        assertEquals("temple_fg.png", WallpaperRotation.companion(temple, WallpaperRotation.FG).getName());
        assertEquals("temple_lock.jpg", WallpaperRotation.companion(temple, WallpaperRotation.LOCK).getName());
        assertNull(WallpaperRotation.companion(temple, WallpaperRotation.LOCK_FG));
        assertNull(WallpaperRotation.companion(shore, WallpaperRotation.FG));
    }

    @Test
    public void companionNames() {
        assertTrue(WallpaperRotation.isCompanion("a_fg.png"));
        assertTrue(WallpaperRotation.isCompanion("a_lock.jpg"));
        assertTrue(WallpaperRotation.isCompanion("a_lock_fg.png"));
        assertFalse(WallpaperRotation.isCompanion("fig.jpg"));
        assertFalse(WallpaperRotation.isCompanion("block.jpg"));
    }

    @Test
    public void pickerLabels() {
        assertEquals("Periya kovil dusk", ZenithMenuActivity.label("periya-kovil_dusk.jpg"));
    }
}
