/**
 * Community Media Configuration for Meet a Crocheter (meetacrocheter.com)
 *
 * Zero-code-edit folder drop-in:
 * Drop `.jpg`, `.jpeg`, `.png`, `.webp`, or `.avif` files into:
 * - `src/assets/hero/`
 * - `src/assets/showcase/`
 * - `src/assets/featured/`
 * - `src/assets/makers/`
 *
 * Files are loaded in sorted filename order and automatically override the
 * placeholder URLs below. Empty folders fall back to the placeholders.
 */

const heroGlobs = import.meta.glob<string>("../assets/hero/*.{jpg,jpeg,png,webp,avif}", {
  eager: true,
  import: "default",
});
const showcaseGlobs = import.meta.glob<string>("../assets/showcase/*.{jpg,jpeg,png,webp,avif}", {
  eager: true,
  import: "default",
});
const featuredGlobs = import.meta.glob<string>("../assets/featured/*.{jpg,jpeg,png,webp,avif}", {
  eager: true,
  import: "default",
});
const makersGlobs = import.meta.glob<string>("../assets/makers/*.{jpg,jpeg,png,webp,avif}", {
  eager: true,
  import: "default",
});

function sortedUrls(globResult: Record<string, string>): string[] {
  return Object.keys(globResult)
    .sort((a, b) => a.localeCompare(b))
    .map((key) => globResult[key]);
}

export const heroImages = sortedUrls(heroGlobs);
export const showcaseImages = sortedUrls(showcaseGlobs);
export const featuredImages = sortedUrls(featuredGlobs);
export const makerImages = sortedUrls(makersGlobs);

const fallbackMedia: Record<string, string> = {
  "./assets/daytake-01.webp": "https://cdn.21st.dev/assets/mirror/12/1293c660f9089a369b8a3d3de70e28a24a8e7a5c5ee5afd1d664302799ebc792.webp",
  "./assets/daytake-02.webp": "https://cdn.21st.dev/assets/mirror/25/256fbb5362175790f37db269644d857d40a0dfcb648c6459a3cc6df41e5231e3.webp",
  "./assets/daytake-03.webp": "https://cdn.21st.dev/assets/mirror/e7/e779640fb1b88499df8a3ac7f4d6374a0654fc7d34049e3a32ad8a071e11003f.webp",
  "./assets/daytake-04.webp": "https://cdn.21st.dev/assets/mirror/bc/bc58c74cc973b140caecff89104f0b200d2c2db1a33d9862636d83597e6af97f.webp",
  "./assets/daytake-05.webp": "https://cdn.21st.dev/assets/mirror/6f/6f79701569ee7ad7dc1b179cab20b3eecc3407ce711acd1e0f32bacd9ad6c2d4.webp",
  "./assets/daytake-06.webp": "https://cdn.21st.dev/assets/mirror/18/181456a851a1edf6dc66005a8f265d31d35516dd717c3fc9d7b774e222d7fbc8.webp",
  "./assets/daytake-07.webp": "https://cdn.21st.dev/assets/mirror/51/5128e0817f8b73905695fd8851283f8dfa44f15a5b002878a85615c8413a3426.webp",
  "./assets/daytake-08.webp": "https://cdn.21st.dev/assets/mirror/a3/a3ca49270ce25f08e70635ec934b677a71960ba1bf2a694296e95e438417cc60.webp",
  "./assets/daytake-09.webp": "https://cdn.21st.dev/assets/mirror/37/371daa6b191b5b69979aae9e245997d58bf9608344ef5bd7f434553d4c7c8f11.webp",
  "./assets/daytake-10.webp": "https://cdn.21st.dev/assets/mirror/0f/0f96b71954fbbf305d68eb9a9c9505ce2e5b8a937e81c03482fb9044b4217dc8.webp",
  "./assets/daytake-11.webp": "https://cdn.21st.dev/assets/mirror/ed/ed939aa50644dc30464981a4d0510df37006ededb7a204330b380e287e5898a9.webp",
  "./assets/daytake-12.webp": "https://cdn.21st.dev/assets/mirror/83/8319e62e06739aaee34d1001bc1247cfa9621f31cbc70ae715a241109bd07e2f.webp",
  "./assets/daytake-13.webp": "https://cdn.21st.dev/assets/mirror/9e/9e74bf9faf23a84e841676c1a3d99fe233dfdeeaf34b766d7cef0864c62d4bff.webp",
};

const pick = (list: string[], index: number, fallbackKey: string): string =>
  list.length > 0 ? list[index % list.length] : fallbackMedia[fallbackKey];

export const communityMedia: Readonly<Record<string, string>> = {
  "./assets/daytake-01.webp": makerImages[0] ?? pick(heroImages, 0, "./assets/daytake-01.webp"),
  "./assets/daytake-02.webp": pick(heroImages, 1, "./assets/daytake-02.webp"),
  "./assets/daytake-03.webp": pick(showcaseImages, 0, "./assets/daytake-03.webp"),
  "./assets/daytake-04.webp": pick(showcaseImages, 1, "./assets/daytake-04.webp"),
  "./assets/daytake-05.webp": makerImages[1] ?? pick(showcaseImages, 2, "./assets/daytake-05.webp"),
  "./assets/daytake-06.webp": pick(heroImages, 2, "./assets/daytake-06.webp"),
  "./assets/daytake-07.webp": pick(showcaseImages, 3, "./assets/daytake-07.webp"),
  "./assets/daytake-08.webp": makerImages[2] ?? pick(featuredImages, 1, "./assets/daytake-08.webp"),
  "./assets/daytake-09.webp": pick(showcaseImages, 4, "./assets/daytake-09.webp"),
  "./assets/daytake-10.webp": makerImages[3] ?? pick(heroImages, 3, "./assets/daytake-10.webp"),
  "./assets/daytake-11.webp": pick(showcaseImages, 5, "./assets/daytake-11.webp"),
  "./assets/daytake-12.webp": pick(heroImages, 4, "./assets/daytake-12.webp"),
  "./assets/daytake-13.webp": featuredImages[0] ?? pick(showcaseImages, 6, "./assets/daytake-13.webp"),
};
