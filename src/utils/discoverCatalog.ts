import coverBoxBreathing from '../assets/images/discover_breath_1793765860138.jpg';
import coverSeatedBodyScan from '../assets/illustrations/discover-seated-body-scan.svg';
import coverNeckShoulderStretch from '../assets/images/movement_neck_tilt_1796038320993.jpg';
import coverSeatedUpperBackRotation from '../assets/images/movement_seated_twist_1796038325498.jpg';
import coverTaiChiCloudHands from '../assets/images/discover_tai_chi_cloud_hands_1796111156769.jpg';
import coverSeatedBaduanjin from '../assets/images/discover_seated_baduanjin_1796111157781.jpg';
import coverChairYoga from '../assets/images/discover_chair_yoga_1796111157784.jpg';
import coverSupportedHeelRaises from '../assets/images/discover_supported_heel_raises_1796111157682.jpg';
import coverGentleMarchInPlace from '../assets/images/movement_chair_stand_1796038321667.jpg';
import coverOneSongDanceBreak from '../assets/images/discover_dance_break_1796111159086.jpg';
import coverAfterLunchWalk from '../assets/images/movement_easy_walk_1796038320122.jpg';
import coverEasyStairWalk from '../assets/images/discover_easy_stair_walk_1796111158967.jpg';
import type { DiscoverCatalogId } from './discoverStore';

export type DiscoverMediaType = 'audio' | 'video';

export interface DiscoverPublisher {
  name: string;
  url: string;
}

export type DiscoverCategory =
  | 'Breath & Mindfulness'
  | 'Stretch & Release'
  | 'Tai Chi & Mindful Movement'
  | 'Yoga & Gentle Strength'
  | 'Energy & Release'
  | 'Everyday Movement & Play';

export interface DiscoverItem {
  id: DiscoverCatalogId;
  title: string;
  activityType: DiscoverCategory;
  coverUrl: string;
  /** Tailwind object-position class tuned to each cover photo's focal subject */
  coverPositionClass: string;
  /** Bottom tonal gradient scrim sampled from the cover's dominant dark hue for white title contrast */
  coverScrimClass: string;
  /** Standalone webpage opened inside full-screen WebView */
  articleUrl: string;
  /** Internal prototype provenance marker (not rendered in UI) */
  source: 'demo';
}

const DEFAULT_ARTICLE_URL = '/discover-article.html';

export const DISCOVER_ITEMS: DiscoverItem[] = [
  {
    id: 'box-breathing',
    title: 'Box Breathing',
    activityType: 'Breath & Mindfulness',
    coverUrl: coverBoxBreathing,
    coverPositionClass: 'object-[63%_56%]',
    coverScrimClass:
      'bg-[linear-gradient(to_top,rgba(22,39,29,0.92)_0%,rgba(22,39,29,0.60)_46%,rgba(22,39,29,0.16)_76%,rgba(22,39,29,0)_100%)]',
    articleUrl: DEFAULT_ARTICLE_URL,
    source: 'demo',
  },
  {
    id: 'neck-shoulder-stretch',
    title: 'Neck & Shoulder Stretch',
    activityType: 'Stretch & Release',
    coverUrl: coverNeckShoulderStretch,
    coverPositionClass: 'object-[50%_20%]',
    coverScrimClass:
      'bg-[linear-gradient(to_top,rgba(45,42,48,0.88)_0%,rgba(45,42,48,0.52)_46%,rgba(45,42,48,0.12)_76%,rgba(45,42,48,0)_100%)]',
    articleUrl: DEFAULT_ARTICLE_URL,
    source: 'demo',
  },
  {
    id: 'tai-chi-cloud-hands',
    title: 'Tai Chi Cloud Hands',
    activityType: 'Tai Chi & Mindful Movement',
    coverUrl: coverTaiChiCloudHands,
    coverPositionClass: 'object-[50%_28%]',
    coverScrimClass:
      'bg-[linear-gradient(to_top,rgba(42,38,32,0.88)_0%,rgba(42,38,32,0.54)_46%,rgba(42,38,32,0.12)_76%,rgba(42,38,32,0)_100%)]',
    articleUrl: DEFAULT_ARTICLE_URL,
    source: 'demo',
  },
  {
    id: 'chair-yoga',
    title: 'Chair Yoga',
    activityType: 'Yoga & Gentle Strength',
    coverUrl: coverChairYoga,
    coverPositionClass: 'object-[50%_30%]',
    coverScrimClass:
      'bg-[linear-gradient(to_top,rgba(46,37,28,0.88)_0%,rgba(46,37,28,0.54)_46%,rgba(46,37,28,0.12)_76%,rgba(46,37,28,0)_100%)]',
    articleUrl: DEFAULT_ARTICLE_URL,
    source: 'demo',
  },
  {
    id: 'gentle-march-in-place',
    title: 'Gentle March in Place',
    activityType: 'Energy & Release',
    coverUrl: coverGentleMarchInPlace,
    coverPositionClass: 'object-[46%_28%]',
    coverScrimClass:
      'bg-[linear-gradient(to_top,rgba(44,42,46,0.88)_0%,rgba(44,42,46,0.52)_46%,rgba(44,42,46,0.12)_76%,rgba(44,42,46,0)_100%)]',
    articleUrl: DEFAULT_ARTICLE_URL,
    source: 'demo',
  },
  {
    id: 'after-lunch-walk',
    title: 'After-Lunch Walk',
    activityType: 'Everyday Movement & Play',
    coverUrl: coverAfterLunchWalk,
    coverPositionClass: 'object-[50%_30%]',
    coverScrimClass:
      'bg-[linear-gradient(to_top,rgba(44,43,48,0.88)_0%,rgba(44,43,48,0.52)_46%,rgba(44,43,48,0.12)_76%,rgba(44,43,48,0)_100%)]',
    articleUrl: DEFAULT_ARTICLE_URL,
    source: 'demo',
  },
  {
    id: 'seated-body-scan',
    title: 'Seated Body Scan',
    activityType: 'Breath & Mindfulness',
    coverUrl: coverSeatedBodyScan,
    coverPositionClass: 'object-[50%_46%]',
    coverScrimClass:
      'bg-[linear-gradient(to_top,rgba(44,39,34,0.86)_0%,rgba(44,39,34,0.50)_44%,rgba(44,39,34,0.10)_74%,rgba(44,39,34,0)_100%)]',
    articleUrl: DEFAULT_ARTICLE_URL,
    source: 'demo',
  },
  {
    id: 'seated-upper-back-rotation',
    title: 'Seated Upper-Back Rotation',
    activityType: 'Stretch & Release',
    coverUrl: coverSeatedUpperBackRotation,
    coverPositionClass: 'object-[50%_28%]',
    coverScrimClass:
      'bg-[linear-gradient(to_top,rgba(45,42,46,0.88)_0%,rgba(45,42,46,0.52)_46%,rgba(45,42,46,0.12)_76%,rgba(45,42,46,0)_100%)]',
    articleUrl: DEFAULT_ARTICLE_URL,
    source: 'demo',
  },
  {
    id: 'seated-baduanjin',
    title: 'Seated Baduanjin',
    activityType: 'Tai Chi & Mindful Movement',
    coverUrl: coverSeatedBaduanjin,
    coverPositionClass: 'object-[50%_28%]',
    coverScrimClass:
      'bg-[linear-gradient(to_top,rgba(46,39,31,0.88)_0%,rgba(46,39,31,0.54)_46%,rgba(46,39,31,0.12)_76%,rgba(46,39,31,0)_100%)]',
    articleUrl: DEFAULT_ARTICLE_URL,
    source: 'demo',
  },
  {
    id: 'supported-heel-raises',
    title: 'Supported Heel Raises',
    activityType: 'Yoga & Gentle Strength',
    coverUrl: coverSupportedHeelRaises,
    coverPositionClass: 'object-[50%_24%]',
    coverScrimClass:
      'bg-[linear-gradient(to_top,rgba(44,36,27,0.88)_0%,rgba(44,36,27,0.54)_46%,rgba(44,36,27,0.12)_76%,rgba(44,36,27,0)_100%)]',
    articleUrl: DEFAULT_ARTICLE_URL,
    source: 'demo',
  },
  {
    id: 'one-song-dance-break',
    title: 'One-Song Dance Break',
    activityType: 'Energy & Release',
    coverUrl: coverOneSongDanceBreak,
    coverPositionClass: 'object-[50%_26%]',
    coverScrimClass:
      'bg-[linear-gradient(to_top,rgba(44,33,26,0.88)_0%,rgba(44,33,26,0.54)_46%,rgba(44,33,26,0.12)_76%,rgba(44,33,26,0)_100%)]',
    articleUrl: DEFAULT_ARTICLE_URL,
    source: 'demo',
  },
  {
    id: 'easy-stair-walk',
    title: 'Easy Stair Walk',
    activityType: 'Everyday Movement & Play',
    coverUrl: coverEasyStairWalk,
    coverPositionClass: 'object-[50%_8%]',
    coverScrimClass:
      'bg-[linear-gradient(to_top,rgba(36,39,38,0.88)_0%,rgba(36,39,38,0.52)_46%,rgba(36,39,38,0.12)_76%,rgba(36,39,38,0)_100%)]',
    articleUrl: DEFAULT_ARTICLE_URL,
    source: 'demo',
  },
];
