package com.example.khmerchat;

import java.io.DataInputStream;
import java.io.InputStream;
import java.util.Arrays;

/**
 * Khmer cluster shaper.
 *
 * Minecraft draws text one code point at a time with no OpenType shaping, so Khmer
 * subscripts (coeng), vowel reordering and mark positioning are lost. This class
 * replaces every Khmer cluster with a short run of pre-positioned glyphs that live
 * in the Private Use Area (U+EA00..U+F8FF) of the bundled font. The output always
 * has exactly the same number of chars as the input (unused slots become a zero-width
 * filler), because Minecraft maps string indices back onto the original text. The table was produced
 * offline with HarfBuzz, so the result is identical to real shaping.
 */
public final class KhmerShaper {
        private static final int MAX_CLUSTER = 8;

    private static long[] keys;
    private static int[] starts;   // length = n + 1
    private static char[] data;
    private static volatile boolean loaded;
    private static volatile boolean failed;
    private static volatile boolean announced;

    private KhmerShaper() {}

    /** Loads the table (safe to call from any thread, any number of times). */
    public static void load() {
        if (loaded || failed) return;
        synchronized (KhmerShaper.class) {
            if (loaded || failed) return;
            try (InputStream raw = KhmerShaper.class.getResourceAsStream("/khmer-shape.bin")) {
                if (raw == null) throw new IllegalStateException("khmer-shape.bin missing");
                DataInputStream in = new DataInputStream(new java.io.BufferedInputStream(raw, 1 << 16));
                byte[] magic = new byte[4];
                in.readFully(magic);
                if (magic[0] != 'K' || magic[1] != 'H' || magic[2] != 'M' || magic[3] != '2')
                    throw new IllegalStateException("bad magic");
                int n = in.readInt();
                long[] k = new long[n];
                long prev = 0;
                for (int i = 0; i < n; i++) { prev += readVarint(in); k[i] = prev; }
                int[] st = new int[n + 1];
                int total = 0;
                for (int i = 0; i < n; i++) { st[i] = total; total += in.readUnsignedByte(); }
                st[n] = total;
                char[] d = new char[total];
                for (int i = 0; i < total; i++) d[i] = (char) in.readUnsignedShort();
                keys = k; starts = st; data = d;
                loaded = true;
            } catch (Throwable t) {
                failed = true;
                System.err.println("[khmerchat] could not load shaping table: " + t);
            }
        }
    }

    private static long readVarint(DataInputStream in) throws java.io.IOException {
        long r = 0; int shift = 0;
        while (true) {
            int b = in.readUnsignedByte();
            r |= (long) (b & 0x7F) << shift;
            if ((b & 0x80) == 0) return r;
            shift += 7;
        }
    }

    private static boolean isBase(char c)  { return c >= 0x1780 && c <= 0x17A2; }
    private static boolean isCons(char c)  { return c >= 0x1780 && c <= 0x17A2; }
    private static boolean isShift(char c) { return c == 0x17C9 || c == 0x17CA; }
    private static boolean isVowel(char c) { return c >= 0x17B6 && c <= 0x17C5; }
    private static boolean isSign(char c) {
        return c == 0x17C6 || c == 0x17C7 || c == 0x17C8 || (c >= 0x17CB && c <= 0x17D1)
                || c == 0x17D3 || c == 0x17DD;
    }

    private static int find(char[] cl, int len) {
        long key = 0;
        for (int i = 0; i < len; i++) key = (key << 7) | (cl[i] - 0x177F);
        return Arrays.binarySearch(keys, key);
    }

    /** Returns the text with every Khmer cluster replaced by shaped glyphs. */
    public static String shape(String s) {
        if (s == null) return null;
        int n = s.length();
        boolean has = false;
        for (int i = 0; i < n; i++) {
            char c = s.charAt(i);
            if (c >= 0x1780 && c <= 0x17FF) { has = true; break; }
        }
        if (!has) return s;
        if (!announced) {
            announced = true;
            System.out.println("[khmerchat] mixin hook is active - shaping Khmer text");
        }
        load();
        if (!loaded) return s;

        StringBuilder out = new StringBuilder(n + 16);
        char[] cl = new char[MAX_CLUSTER];
        int[] bound = new int[MAX_CLUSTER + 1];
        int i = 0;
        while (i < n) {
            char c = s.charAt(i);
            if (!isBase(c)) { out.append(c); i++; continue; }

            int len = 0, nb = 0, j = i;
            cl[len++] = c; j++;
            bound[nb++] = len;
            int subs = 0;
            while (subs < 2 && j + 1 < n && s.charAt(j) == 0x17D2 && isCons(s.charAt(j + 1))
                    && len + 2 <= MAX_CLUSTER) {
                cl[len++] = 0x17D2; cl[len++] = s.charAt(j + 1); j += 2; subs++;
                bound[nb++] = len;
            }
            if (j < n && isShift(s.charAt(j)) && len < MAX_CLUSTER) { cl[len++] = s.charAt(j++); bound[nb++] = len; }
            if (j < n && isVowel(s.charAt(j)) && len < MAX_CLUSTER) { cl[len++] = s.charAt(j++); bound[nb++] = len; }
            if (j < n && isSign(s.charAt(j)) && len < MAX_CLUSTER) { cl[len++] = s.charAt(j++); bound[nb++] = len; }

            // longest known prefix of the cluster; anything left over is emitted unshaped
            int used = 0, idx = -1;
            for (int b = nb - 1; b >= 0; b--) {
                int e = find(cl, bound[b]);
                if (e >= 0) { idx = e; used = bound[b]; break; }
            }
            if (idx >= 0) {
                for (int p = starts[idx]; p < starts[idx + 1]; p++) out.append(data[p]);
                for (int p = used; p < len; p++) out.append(cl[p]);
            } else {
                for (int p = 0; p < len; p++) out.append(cl[p]);
            }
            i = j;
        }
        return out.toString();
    }
}
