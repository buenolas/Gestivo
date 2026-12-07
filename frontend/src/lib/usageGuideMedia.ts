import manifest from "../../guide-videos.manifest.json";

const availableLessons: readonly number[] = manifest.availableLessons;

export function isGuideVideoAvailable(number: number): boolean {
  return availableLessons.includes(number);
}

export function guideVideoUrl(number: number): string {
  return import.meta.env.BASE_URL + "guide-videos/" + String(number).padStart(2, "0") + ".mp4";
}
