/**
 * Keyword-focused Buy and Rent page copy for Jaipur and its localities (longer, unique
 * copy is added a few localities at a time by the weekly SEO run).
 *
 * `applySeoCopy()` fills a page's copy only if that page has never had any, or if it still has
 * the exact older text named in `upgradeFrom`. Anything an editor writes (or clears) in
 * Admin → Locations always wins and is never overwritten.
 */
import type { DealSeo } from '@nexus/shared';
import { City } from '../models/misc.models.js';

type PageCopy = {
  buySeo: DealSeo;
  rentSeo: DealSeo;
  /**
   * Older copy this entry replaces. A page whose stored intro is still exactly this text was
   * never edited in Admin, so it gets the new copy; any edited page is left alone.
   */
  upgradeFrom?: Partial<Record<'buySeo' | 'rentSeo', string>>;
};

export const SEO_COPY: {
  city: string;
  copy: PageCopy;
  localities: Record<string, PageCopy>;
}[] = [
  {
    city: 'jaipur',
    copy: {
      buySeo: {
        title: 'Buy Property in Jaipur: Flats, Houses & Plots',
        description:
          'Buy flats, houses, villas and plots in Jaipur. 2 and 3 BHK, ready to move and new projects with photos, prices and direct contact on NEXUS Estate.',
        h1: 'Property for Sale in Jaipur',
        intro:
          'Looking for property in Jaipur? Browse flats, independent houses, villas and plots for sale across the city, from established colonies like Vaishali Nagar, Malviya Nagar and Mansarovar to growing areas along Ajmer Road, Tonk Road and Jagatpura. Filter 2 BHK and 3 BHK flats by budget, pick ready to move homes or new projects, and see RERA numbers where the seller has added them. Every listing is checked by our team before it goes live, and you contact owners, agents and builders directly. Jaipur me flat, makan ya plot kharidna hai? Apna budget aur area chuniye.',
      },
      rentSeo: {
        title: 'Flats & Houses for Rent in Jaipur: 1, 2, 3 BHK',
        description:
          'Find flats, houses, rooms and PGs for rent in Jaipur. Compare rent, deposit and furnishing, and contact owners and agents directly on NEXUS Estate.',
        h1: 'Flats & Houses for Rent in Jaipur',
        intro:
          'Find a flat or house for rent in Jaipur that fits your budget. Compare 1 BHK, 2 BHK and 3 BHK flats, independent houses, rooms and PGs on rent in areas like Vaishali Nagar, Malviya Nagar, Mansarovar, C-Scheme and Jagatpura. Filter by furnished, semi furnished or unfurnished, check the monthly rent and deposit, and talk to owners and agents directly. Offices and shops for rent are listed too. Jaipur me kiraye par makan ya flat chahiye? Area aur budget chuniye.',
      },
    },
    localities: {
      'vaishali-nagar': {
        buySeo: {
          title: 'Flats & Houses for Sale in Vaishali Nagar, Jaipur',
          description:
            '2 and 3 BHK flats, houses, villas and plots for sale in Vaishali Nagar, Jaipur. See prices, photos and locality rates, and contact owners on NEXUS Estate.',
          h1: 'Flats & Property for Sale in Vaishali Nagar, Jaipur',
          intro:
            'Vaishali Nagar is one of the most popular residential areas in west Jaipur, close to Gandhi Path, Queens Road, Amrapali Circle and Ajmer Road. Browse 2 BHK and 3 BHK flats, builder floors, independent houses, villas and plots for sale in Vaishali Nagar, along with shops and offices on its busy market roads. Compare asking prices and the locality’s price per sq ft below, and contact owners, agents and builders directly. Vaishali Nagar Jaipur me flat ya makan kharidna hai? Yahan dekhiye.',
        },
        rentSeo: {
          title: 'Flats for Rent in Vaishali Nagar, Jaipur: 1-3 BHK',
          description:
            '1, 2 and 3 BHK flats, houses, rooms and PGs for rent in Vaishali Nagar, Jaipur. Furnished and family options with direct owner contact on NEXUS Estate.',
          h1: 'Flats & Houses for Rent in Vaishali Nagar, Jaipur',
          intro:
            'Looking for a flat for rent in Vaishali Nagar, Jaipur? Compare 1 BHK, 2 BHK and 3 BHK flats, independent houses, rooms and PGs on rent near Gandhi Path, Queens Road, Amrapali Circle and the Vaishali Nagar market. Filter furnished and semi furnished homes, check the monthly rent and deposit, and see typical rents by BHK for the locality below. Contact owners and agents directly. Vaishali Nagar me kiraye par flat ya room chahiye? Yahan dekhiye.',
        },
      },
      mansarovar: {
        buySeo: {
          title: 'Flats & Houses for Sale in Mansarovar, Jaipur',
          description:
            'Buy flats, independent houses and plots in Mansarovar, Jaipur. 2 and 3 BHK homes near the metro and Madhyam Marg, with direct owner contact on NEXUS Estate.',
          h1: 'Property for Sale in Mansarovar, Jaipur',
          intro:
            'Mansarovar is one of the largest planned residential areas of Jaipur, in the south-west of the city. It is laid out in sectors with wide internal roads, parks and a neighbourhood market in almost every part, and it has grown over the years into a complete township where families can live, study, shop and commute without leaving the area. Most homes for sale here are independent houses and builder floors in the older sectors, plus apartments in societies around Shipra Path, Madhyam Marg and New Sanganer Road. Plots come up for resale too, mostly in the outer parts towards the newer extensions. Before you buy, ask for the patta, the approved map and the society or JDA papers, and check that the floor you are buying matches the sanctioned plan. Connectivity is one of the main reasons people choose Mansarovar. The Pink Line metro starts at Mansarovar station and runs east through Shyam Nagar, Ram Nagar, Civil Lines and the railway station to Chandpole and Badi Chaupar in the Walled City. By road, New Sanganer Road, Gopalpura Bypass, Tonk Road and Ajmer Road are all a short drive away, and Durgapura and Sanganer are close for the airport side. Daily life is easy: Madhyam Marg and Shipra Path have large shopping streets, and the area has many schools, coaching institutes, hospitals, clinics, banks and parks. Families who rent in Mansarovar often stay on and buy here, because they already know the sector and the schools. Browse flats, independent houses, builder floors and plots for sale in Mansarovar below. The page shows the locality price per sq ft worked out from current listings, so you can compare an asking price before you call. Every listing is checked by our team before it goes live, and you contact owners, agents and builders directly. Mansarovar Jaipur me ghar ya flat kharidna hai? Yahan dekhiye.',
        },
        rentSeo: {
          title: 'Flats for Rent in Mansarovar, Jaipur: 1-3 BHK',
          description:
            '1, 2 and 3 BHK flats, houses, rooms and PGs for rent in Mansarovar, Jaipur. Homes near the metro and Madhyam Marg with direct owner contact on NEXUS Estate.',
          h1: 'Flats & Houses for Rent in Mansarovar, Jaipur',
          intro:
            'Mansarovar is one of the easiest parts of Jaipur to find a home on rent. It is a large planned area in south-west Jaipur with many sectors, so there is a steady supply of rental floors in independent houses, flats in societies, and rooms and PGs for students and working people. The Pink Line metro starts at Mansarovar station and goes to Civil Lines, the railway station and the Walled City, which makes daily travel simple for office-goers and students. Families often prefer the quieter inner sectors near a park, while people who commute every day look for homes within walking distance of the metro or New Sanganer Road. Gopalpura, with its coaching institutes, Tonk Road, Durgapura and Ajmer Road are all a short drive away. Madhyam Marg and Shipra Path have big markets for groceries, clothes and eating out, and the area has many schools, coaching centres, hospitals and clinics. Most homes here are 1, 2 and 3 BHK floors in independent houses and flats in societies; ask the owner whether parking, water supply and the electricity meter are separate before you agree. Before you move in, read the rent agreement line by line, agree the deposit and notice period in writing, and complete tenant police verification. Compare 1 BHK, 2 BHK and 3 BHK flats, houses, rooms and PGs for rent in Mansarovar below. Check the monthly rent, deposit and furnishing, and see typical rents by BHK worked out from current listings, so you know a fair price before you visit. Every listing is checked by our team before it goes live, and you talk to owners and agents directly. Mansarovar me kiraye par flat ya room chahiye? Yahan dekhiye.',
        },
        // The first, shorter copy (Nov 2026 locality batch). Replaced only while a page still has it word for word.
        upgradeFrom: {
          buySeo:
            'Mansarovar is a planned residential area in south-west Jaipur, laid out in sectors with wide internal roads, parks and neighbourhood markets. Buyers here mostly look at independent houses and builder floors in the older sectors, and apartments in societies around Shipra Path, Madhyam Marg and New Sanganer Road. The Pink Line metro begins at Mansarovar, so a daily ride to Civil Lines, the railway station or the Walled City is easy, and Gopalpura, Tonk Road and Ajmer Road are a short drive away. Schools, hospitals, coaching centres and big shopping streets are all inside the area, which is why many families who rent here end up buying here. Browse flats, houses and plots for sale in Mansarovar below, check the locality price per sq ft from current listings, and contact owners, agents and builders directly. Mansarovar Jaipur me ghar ya flat kharidna hai? Yahan dekhiye.',
          rentSeo:
            'Mansarovar is one of the easiest parts of Jaipur to rent in: there is a large supply of rental floors in independent houses, flats in societies and rooms for students and working people. Tenants like the Pink Line metro from Mansarovar station, the markets on Madhyam Marg and Shipra Path, and the number of schools and coaching institutes nearby in Mansarovar and neighbouring Gopalpura. Families often prefer the quieter inner sectors, while those who commute every day look for homes within walking distance of the metro or New Sanganer Road. Compare 1 BHK, 2 BHK and 3 BHK flats, houses and PGs for rent in Mansarovar below, check the rent and deposit, and see typical rents by BHK worked out from current listings. Mansarovar me kiraye par flat ya room chahiye? Yahan dekhiye.',
        },
      },
      'jawahar-nagar': {
        buySeo: {
          title: 'Houses & Flats for Sale in Jawahar Nagar, Jaipur',
          description:
            'Independent houses, floors, flats and plots for sale in Jawahar Nagar, Jaipur, next to Raja Park. Resale homes with direct owner contact on NEXUS Estate.',
          h1: 'Property for Sale in Jawahar Nagar, Jaipur',
          intro:
            'Jawahar Nagar is an established residential colony in central-east Jaipur (PIN code 302004), next to Raja Park, Tilak Nagar and Bapu Nagar. It is laid out in numbered sectors with internal roads and parks, and it has been a settled family area for decades, so most of what comes up for sale is resale property rather than new projects. Typical homes here are independent houses, floors in older houses that owners sell one by one, and a smaller number of flats in low-rise buildings. Commercial property such as shops and small offices comes up on the main roads and near the market. Because many houses are old, check the patta, the approved map, the chain of earlier sale deeds and any pending dues with the seller before you pay a token amount. The location is the main reason buyers look at Jawahar Nagar. The Raja Park market is next door, and the city centre, Tilak Nagar, Bapu Nagar, Jawaharlal Nehru Marg and Malviya Nagar are a short drive away, so daily trips to offices, colleges and hospitals stay short. Schools, coaching centres, clinics, banks and neighbourhood shops are spread across the sectors. Browse independent houses, floors, flats, plots and shops for sale in Jawahar Nagar below. When there are current listings, the page shows the locality price per sq ft worked out from them, so you can compare an asking price before you call. Every listing is checked by our team before it goes live, and you contact owners, agents and builders directly. Jawahar Nagar Jaipur me makan ya flat kharidna hai? Yahan dekhiye.',
        },
        rentSeo: {
          title: 'Flats & Rooms for Rent in Jawahar Nagar, Jaipur',
          description:
            'Flats, house floors, rooms and PGs for rent in Jawahar Nagar, Jaipur, near Raja Park. Compare rent and deposit, and contact owners on NEXUS Estate.',
          h1: 'Flats & Houses for Rent in Jawahar Nagar, Jaipur',
          intro:
            'Jawahar Nagar is a settled residential colony in central-east Jaipur, next to Raja Park, Tilak Nagar and Bapu Nagar. It suits families and working people who want a central address, with markets, schools and hospitals close by and short trips to most parts of the city. Most homes on rent here are floors in independent houses: 1 BHK and 2 BHK floors for small families and working couples, and full houses or 3 BHK floors for bigger families. Rooms and PGs for students and working people are also available, mostly close to the main roads and the market. Some shops and small offices are let out on the busier roads. Raja Park market is next door for daily shopping and eating out, and Jawaharlal Nehru Marg, Malviya Nagar, Tilak Nagar and the city centre are a short drive away. Schools, coaching centres, clinics and banks are spread across the sectors. In older houses, ask the owner about parking, water supply, a separate electricity meter and who pays for repairs before you agree. Before you move in, get a written rent agreement, agree the deposit and notice period, and complete tenant police verification. Compare flats, house floors, rooms and PGs for rent in Jawahar Nagar below. Check the monthly rent, deposit and furnishing, and when there are current listings see typical rents by BHK worked out from them. Every listing is checked by our team before it goes live, and you talk to owners and agents directly. Jawahar Nagar me kiraye par flat ya room chahiye? Yahan dekhiye.',
        },
      },
      'c-scheme': {
        buySeo: {
          title: 'Flats & Homes for Sale in C-Scheme, Jaipur',
          description:
            'Buy premium flats, bungalows, builder floors and offices in C-Scheme, central Jaipur, near MI Road and Statue Circle. Direct contact on NEXUS Estate.',
          h1: 'Property for Sale in C-Scheme, Jaipur',
          intro:
            'C-Scheme is one of the most central and premium addresses in Jaipur. It sits just south and west of the walled city, close to MI Road, Statue Circle, Central Park, the secretariat area and Jaipur Junction railway station. Its quiet, tree-lined roads such as Ashok Marg, Sardar Patel Marg and Prithviraj Road are known for large bungalows and older independent houses, while the busier main roads carry showrooms, banks, hotels and offices. Neighbouring areas include Ashok Nagar, Bani Park, Bapu Nagar and the city end of Tonk Road. Most land in C-Scheme was built on long ago, so new supply is small. When a new apartment building comes up, it is usually on an old bungalow plot and offers 3 and 4 BHK flats with lifts, parking and security. Smaller 1 and 2 BHK flats are rare here. Other common options are builder floors in low-rise buildings and full independent houses, which change hands less often than homes in newer parts of Jaipur. Office space and showrooms on the main roads are another big part of the market. C-Scheme suits senior professionals, doctors, business owners and families who want short trips to work, big hospitals, banks and good schools in central Jaipur. Retired couples like it for the calm inner roads and how close everything is. Buyers on a tighter budget, or families who want a large gated society, often compare it with Vaishali Nagar, Mansarovar or Jagatpura. Before you buy in C-Scheme, ask for the exact road, check the title chain and the approved building map, and for new projects confirm the RERA registration and completion certificate. Make sure the parking slot is written into the sale papers, and check the society or building maintenance dues before you sign. Browse flats, houses, builder floors and commercial property for sale in C-Scheme below, compare asking prices with the locality rate from current listings, and contact owners and agents directly.',
        },
        rentSeo: {
          title: 'Flats & Houses for Rent in C-Scheme, Jaipur',
          description:
            'Rent 3 and 4 BHK flats, builder floors, house portions and offices in C-Scheme, central Jaipur. Compare rent and deposit, contact owners on NEXUS Estate.',
          h1: 'Flats & Houses for Rent in C-Scheme, Jaipur',
          intro:
            "Renting in C-Scheme puts you in the middle of Jaipur. MI Road, Statue Circle, Central Park, the secretariat area, big hospitals and many company offices are a few minutes away, and Jaipur Junction railway station is close. That is why the area is popular with senior professionals, doctors and hospital staff, business owners and families who want to cut down daily travel. Companies also lease homes here for senior staff. Most homes on rent in C-Scheme are large flats in low-rise buildings, builder floors and portions of independent houses on quiet inner roads like Ashok Marg, Sardar Patel Marg and Prithviraj Road. Newer apartment buildings mostly have 3 and 4 BHK flats, often semi-furnished, with lifts and covered parking. Small 1 and 2 BHK flats are harder to find, so tenants with a smaller budget often also look in nearby Bani Park, Bapu Nagar, Ashok Nagar or along Tonk Road. Office space, showrooms and shops for rent sit mainly on the busier commercial roads. A home on an inner road is calm and green, while one facing a main road is easier for autos and buses but noisier. Ask for the exact road before you visit. When you shortlist a flat, check the rent, the security deposit and what it covers, maintenance charges, parking, water supply and power backup, and get a written rent agreement. Tenant police verification is needed in Jaipur, so keep your ID and the owner's details ready. If you work long hours, also ask how far the nearest market, chemist and hospital are, and how easy it is to get an auto or cab late in the evening. Compare flats, builder floors, house portions, offices and shops for rent in C-Scheme below. See typical rents by BHK from current listings, check the photos and furnishing, and talk to owners and agents directly.",
        },
        // The first, shorter copy (Nov 2026 locality batch). Replaced only while a page still has it word for word.
        upgradeFrom: {
          buySeo:
            "C-Scheme is one of Jaipur's most sought-after addresses, right in the centre of the city near MI Road, Statue Circle and Central Park. It is known for large bungalows on wide, green roads such as Ashok Marg, Prithviraj Road and Sardar Patel Marg, along with premium apartments and a dense mix of offices, banks, hospitals and showrooms. Property here comes up for sale less often than in newer areas, so buyers usually move quickly on good homes and well-located commercial spaces. Being central means short trips to the Walled City, the railway station and government offices. Browse apartments, independent homes, offices and showrooms for sale in C-Scheme below, compare asking prices with the locality rate from current listings, and contact owners and agents directly. C-Scheme Jaipur me property kharidni hai? Yahan dekhiye.",
          rentSeo:
            'Renting in C-Scheme puts you in the middle of Jaipur: MI Road, Statue Circle, Central Park, big hospitals and many offices are a few minutes away. The area suits senior professionals, families who want a central and green neighbourhood, and businesses looking for an office or showroom with a prestigious address. Homes are mostly floors in large independent houses and apartments in low-rise buildings, often semi-furnished. Commercial space for rent is concentrated along the main roads. Compare flats, independent floors, offices and shops for rent in C-Scheme below, check the rent, deposit and parking, and see typical rents from current listings. C-Scheme me kiraye par flat ya office chahiye? Yahan dekhiye.',
        },
      },
      'tonk-road': {
        buySeo: {
          title: 'Flats & Property for Sale on Tonk Road, Jaipur',
          description:
            'Buy flats, builder floors, houses and plots on Tonk Road, Jaipur, from Gopalpura and Durgapura to Sanganer and Sitapura. Direct contact on NEXUS Estate.',
          h1: 'Property for Sale on Tonk Road, Jaipur',
          intro:
            'Tonk Road is one of the oldest and busiest residential corridors in Jaipur. It is the city stretch of the Jaipur-Kota highway and runs south from the SMS Hospital and SMS Stadium area, past Lal Kothi, Gopalpura and Durgapura, to Sanganer, Pratap Nagar, Sitapura and the airport side. Homes, colleges, hospitals, offices and showrooms line the whole road, so it works for both families and businesses. It helps to think of Tonk Road in three parts. The city end, near SMS Hospital, C-Scheme and Bapu Nagar, has older, settled colonies and many offices. The middle stretch around Gopalpura, Durgapura and the B2 Bypass junction has a mix of flats, builder floors and independent houses, with schools, coaching centres and markets close by. The south end towards Sanganer, Pratap Nagar and Sitapura has newer apartment projects and plotted colonies, close to the airport and the Sitapura industrial belt. Buyers like the direct link to the city centre and the airport and the easy reach to Malviya Nagar, Gopalpura and Mansarovar. Long-term demand from tenants is steady because of hospitals, colleges and the Sitapura industrial area. Jaipur Metro Phase 2 is planned along this corridor towards Sitapura, and JDA has plans for an elevated road and new underpasses, so expect road work for some years. Treat the metro as a future plus, not a reason to overpay today. Before you buy, pin the exact colony on a map, check the JDA patta or title papers, and for new projects confirm the RERA registration number. Homes set back from the main road are quieter, and resale homes in settled colonies let you see the neighbourhood, water supply and parking before you pay. Browse flats, houses, builder floors, plots and shops for sale on and around Tonk Road below, compare with the locality rate from current listings, and contact owners and agents directly.',
        },
        rentSeo: {
          title: 'Flats for Rent on Tonk Road, Jaipur: 1-3 BHK',
          description:
            '1-3 BHK flats, rooms, house floors and offices for rent on Tonk Road, Jaipur, near SMS Hospital, Durgapura and Sitapura. Owner contact on NEXUS Estate.',
          h1: 'Flats & Houses for Rent on Tonk Road, Jaipur',
          intro:
            'Tonk Road is a practical place to rent in Jaipur because it connects so much of the city. The city end is close to SMS Hospital, SMS Medical College, the stadium and C-Scheme offices. The middle stretch around Gopalpura and Durgapura has colleges, coaching centres and markets. The south end near Sanganer, Pratap Nagar and Sitapura is close to the airport, the Sitapura industrial area and the EPIP zone. That mix brings many kinds of tenants. Doctors, nurses and medical students look near the hospital end. Students often share 2 BHK flats or take rooms and PGs in Gopalpura, Durgapura and the Malviya Nagar side lanes. People who work in Sitapura or near the airport prefer flats in Sitapura, Pratap Nagar or Sanganer to save a long daily drive. Families who want to reach the walled city, offices in the centre and the airport without crossing the whole city also choose this corridor. You will find floors in independent houses in older colonies, flats in newer apartment societies further south, rooms and PGs near colleges, and offices and shops facing the main road. Homes on the main road are easy for buses and autos but can be noisy, while homes a few lanes inside are calmer. Road and metro work is planned along the corridor, so ask about it when you visit. Visit once at peak hour to see the traffic, and check how long it really takes to reach your office or college. When you shortlist a home, check the rent, security deposit, maintenance, parking and water supply, sign a written rent agreement and complete tenant police verification. Compare flats, rooms, house floors and commercial spaces for rent around Tonk Road below, see typical rents by BHK from current listings, and contact owners and agents directly.',
        },
        // The first, shorter copy (Nov 2026 locality batch). Replaced only while a page still has it word for word.
        upgradeFrom: {
          buySeo:
            'Tonk Road is one of the busiest roads in Jaipur, running south from the city centre past SMS Stadium, Lalkothi, Durgapura and Sanganer towards the airport and beyond. Colonies on both sides of the road, such as Durgapura, Barkat Nagar and Mahaveer Nagar, have independent houses and builder floors, while newer apartment projects come up further south. The road itself is lined with offices, showrooms, hospitals and hotels, so it is also a common choice for commercial property. Buyers like the direct connection to the centre and the airport and the easy reach to Malviya Nagar, Gopalpura and Mansarovar. Browse flats, houses, plots and shops for sale on and around Tonk Road below, compare with the locality rate, and contact owners and agents directly. Tonk Road Jaipur par property kharidni hai? Yahan dekhiye.',
          rentSeo:
            'Living on or just off Tonk Road makes commuting simple: the city centre, SMS Hospital area, the airport and the offices along the road are all close. Tenants find floors in independent houses in established colonies like Durgapura and Barkat Nagar, apartments in newer societies further south, and offices and shops facing the main road. Homes set back from the road are quieter, while those near the road are easier for buses and autos. Compare flats, houses and commercial spaces for rent around Tonk Road below, check the rent, deposit and furnishing, and see typical rents by BHK from current listings. Tonk Road par kiraye ka flat ya office chahiye? Yahan dekhiye.',
        },
      },
    },
  },
];

/** True only for pages that have never had Buy/Rent copy; a page an editor cleared stays clear. */
const neverSet = (s: unknown) => s === undefined || s === null;

const squash = (t: string) => t.replace(/\s+/g, ' ').trim();

/** True when the stored copy is still the exact older text that `upgradeFrom` names. */
function stillOldCopy(stored: unknown, oldIntro: string | undefined): boolean {
  if (!oldIntro || !stored || typeof stored !== 'object') return false;
  const intro = (stored as { intro?: unknown }).intro;
  return typeof intro === 'string' && squash(intro) === squash(oldIntro);
}

/** Fills empty Buy/Rent page copy. Returns the pages it filled, e.g. "buy/jaipur". */
export async function applySeoCopy(): Promise<string[]> {
  const filled: string[] = [];
  for (const entry of SEO_COPY) {
    const city = await City.findOne({ slug: entry.city });
    if (!city) continue;
    let changed = false;
    for (const deal of ['buySeo', 'rentSeo'] as const) {
      if (neverSet(city.get(deal))) {
        city.set(deal, entry.copy[deal]);
        filled.push(`${deal === 'buySeo' ? 'buy' : 'rent'}/${entry.city}`);
        changed = true;
      }
    }
    for (const [slug, copy] of Object.entries(entry.localities)) {
      const loc = city.localities.find((l) => l.slug === slug);
      if (!loc) continue;
      for (const deal of ['buySeo', 'rentSeo'] as const) {
        const stored = loc.get(deal);
        if (neverSet(stored) || stillOldCopy(stored, copy.upgradeFrom?.[deal])) {
          loc.set(deal, copy[deal]);
          filled.push(`${deal === 'buySeo' ? 'buy' : 'rent'}/${entry.city}/${slug}`);
          changed = true;
        }
      }
    }
    if (changed) await city.save();
  }
  return filled;
}
