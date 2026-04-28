import sharp from "sharp";

// 64-bit dHash encoded as hex string (16 chars)
export async function computeDHashFromDataUrl(dataUrl: string): Promise<string> {
    const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
    const buffer = Buffer.from(base64, "base64");

    // dHash: resize to 9x8 grayscale, compare adjacent pixels
    const { data } = await sharp(buffer)
        .grayscale()
        .resize(9, 8, { fit: "fill" })
        .raw()
        .toBuffer({ resolveWithObject: true });

    const bits: number[] = [];
    for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
            const left = data[y * 9 + x];
            const right = data[y * 9 + x + 1];
            bits.push(left < right ? 1 : 0);
        }
    }

    // Convert bits to hex
    let hex = "";
    for (let i = 0; i < 64; i += 4) {
        const nibble = (bits[i] << 3) | (bits[i + 1] << 2) | (bits[i + 2] << 1) | bits[i + 3];
        hex += nibble.toString(16);
    }
    return hex;
}

export function hammingDistanceHex64(a: string, b: string): number {
    if (!a || !b || a.length !== b.length) return 64;
    const lookup = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];
    let dist = 0;
    for (let i = 0; i < a.length; i++) {
        const x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
        dist += lookup[x];
    }
    return dist;
}

