import { socialLinks } from './site'

/**
 * Every link in the header and footer lives here so the two never disagree.
 * `section` lists the other pages that should highlight the same header item.
 */
export const mainLinks = [
  { to: '/', label: 'Home', section: [] },
  { to: '/about', label: 'About', section: ['/governance', '/reflections'] },
  { to: '/programmes', label: 'Our work', section: ['/activities', '/gallery'] },
  { to: '/campaigns', label: 'Campaigns', section: ['/donate'] },
  {
    to: '/awards',
    label: 'Awards',
    section: [
      '/awards/nominate',
      '/awards/rules',
      '/awards/vote',
      '/awards/check-vote',
      '/awards/results',
    ],
  },
  { to: '/contact', label: 'Contact', section: ['/request-assistance'] },
]

export const moreLinks = [
  { to: '/request-assistance', label: 'Ask for help' },
  { to: '/donate', label: 'Support a cause' },
  { to: '/activities', label: 'Events' },
  { to: '/gallery', label: 'Photos' },
  { to: '/reflections', label: 'Why we do this' },
  { to: '/governance', label: 'How we are run' },
]

export const footerGroups = [
  {
    title: 'The foundation',
    links: [
      { to: '/about', label: 'About us' },
      { to: '/programmes', label: 'Our work' },
      { to: '/activities', label: 'Events' },
      { to: '/gallery', label: 'Photos' },
      { to: '/reflections', label: 'Why we do this' },
      { to: '/governance', label: 'How we are run' },
    ],
  },
  {
    title: 'Take part',
    links: [
      { to: '/get-involved', label: 'Get involved' },
      { to: '/campaigns', label: 'Campaigns' },
      { to: '/donate', label: 'Support a cause' },
      { to: '/awards', label: 'Community awards' },
      { to: '/activities#hiking-club', label: 'Hiking club' },
    ],
  },
  {
    title: 'Reach us',
    links: [
      { to: '/contact', label: 'Contact us' },
      { to: '/request-assistance', label: 'Ask for help' },
      { href: socialLinks.facebook, label: 'Facebook' },
      { href: socialLinks.instagram, label: 'Instagram' },
    ],
  },
]
