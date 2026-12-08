import {
  Apple, Backpack, BookOpen, CloudRain, CloudSun, Compass, DoorOpen, Droplets, Eraser, Eye, Feather, Fence, FileCheck, Flower2, Focus, Footprints, Gift,
  HandHeart, Handshake, Heart, HeartHandshake, KeyRound, Landmark, LifeBuoy, Lightbulb, Megaphone, MessageCircleHeart, MessageCircleQuestion, Mountain,
  Navigation, Route, Scale, Shield, ShieldCheck, Smile, Sparkles, Sprout, Star, Sun, Umbrella, Users, Wind, type LucideIcon,
} from 'lucide-react'

const MAP: Record<string, LucideIcon> = {
  Apple, Backpack, BookOpen, CloudRain, CloudSun, Compass, DoorOpen, Droplets, Eraser, Eye, Feather, Fence, FileCheck, Flower2, Focus, Footprints, Gift,
  HandHeart, Handshake, Heart, HeartHandshake, KeyRound, Landmark, LifeBuoy, Lightbulb, Megaphone, MessageCircleHeart, MessageCircleQuestion, Mountain,
  Navigation, Route, Scale, Shield, ShieldCheck, Smile, Sparkles, Sprout, Star, Sun, Umbrella, Users, Wind,
}
/** Symbolic icon for a hadith station. */
export function HadithIcon({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
  const I = MAP[name] ?? Star
  return <I size={size} className={className} aria-hidden />
}
