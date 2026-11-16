/**
 * Schemas for every dataset the portal reads. They validate the JSON files in
 * web/data today and define the shapes a database-backed implementation must
 * return later, so pages and API routes never depend on where data lives.
 */
import { z } from "zod";

const nullableNumber = z.number().nullable().optional();
const nullableString = z.string().nullable().optional();

export const landformSchema = z.record(z.string(), z.number());

export const communitySchema = z.object({
  zip: z.string(),
  town: z.string(),
  state: z.string(),
  county: nullableString,
  scid: z.string().nullable(),
  sc_name: z.string().nullable(),
  population: nullableNumber,
  density: nullableNumber,
  landform: landformSchema.nullable().optional(),
  total_acres: nullableNumber,
  tagline: nullableString,
  welcome: nullableString,
  vision1: nullableString,
  vision2: nullableString,
  pop_change_score: nullableNumber,
  dominant_landform: nullableString,
  labor_force_participation_score: nullableNumber,
  unemployment_rate_score: nullableNumber,
  poverty_rate_score: nullableNumber,
  median_household_income_score: nullableNumber,
});
export type Community = z.infer<typeof communitySchema>;
export const communitiesSchema = z.record(z.string(), communitySchema.loose());

export const serviceCenterZipSchema = z.object({
  zip: z.string(),
  town: z.string(),
  state: z.string(),
  population: nullableNumber,
  landform: nullableString,
  secondary_scid: z.union([z.string(), z.number()]).nullable().optional(),
});
export type ServiceCenterZip = z.infer<typeof serviceCenterZipSchema>;

export const serviceCenterSchema = z.object({
  name: z.string(),
  zips: z.array(serviceCenterZipSchema),
  pop_change_score: nullableNumber,
  pop_balance_score: nullableNumber,
  pop_size_score: nullableNumber,
});
export type ServiceCenter = z.infer<typeof serviceCenterSchema>;
export const serviceCentersSchema = z.record(z.string(), serviceCenterSchema.loose());

export const scLocationSchema = z.object({
  name: z.string(),
  lat: z.number(),
  lng: z.number(),
  anchor_zip: z.string(),
  anchor_town: z.string(),
});
export type ScLocation = z.infer<typeof scLocationSchema>;
export const scLocationsSchema = z.record(z.string(), scLocationSchema);

export const scClassificationSchema = z.object({
  name: z.string(),
  border_scale: nullableString,
  economic_type: nullableString,
  role_type: nullableString,
  identity_type: nullableString,
  econ_abbr: nullableString,
  role_abbr: nullableString,
  ident_abbr: nullableString,
  econ_color: nullableString,
  role_color: nullableString,
  ident_color: nullableString,
  border_style: z
    .object({ width: z.number(), opacity: z.number(), dash: z.string() })
    .nullable()
    .optional(),
});
export type ScClassification = z.infer<typeof scClassificationSchema>;
export const scClassificationsSchema = z.record(z.string(), scClassificationSchema.loose());

export const townRecordSchema = z.object({
  search_key: z.string(),
  city: z.string(),
  state: z.string(),
  representative_zip: z.union([z.string(), z.number()]).transform(String).nullable(),
  lat: z.number(),
  lon: z.number(),
  iac_name: nullableString,
  service_status: z.string(),
  total_town_population: nullableNumber,
});
export type TownRecord = z.infer<typeof townRecordSchema>;
export const townIndexSchema = z.array(townRecordSchema);

export const cityLookupEntrySchema = z.object({
  city: z.string(),
  state: z.string(),
  zip: z.string(),
  scid: z.union([z.string(), z.number()]).transform(String).nullable(),
  sc: z.string().nullable(),
});
export const cityLookupSchema = z.record(z.string(), z.array(cityLookupEntrySchema));

export const latLngSchema = z.tuple([z.number(), z.number()]);
export const iacBoundariesSchema = z.record(z.string(), z.array(latLngSchema));
export const serviceAreaSchema = z.array(z.array(z.array(latLngSchema)));

export const businessSchema = z.object({
  name: z.string(),
  address: z.string(),
  url: z.string().nullable(),
  zip: z.string(),
});
export type Business = z.infer<typeof businessSchema>;
export const businessesSchema = z.record(z.string(), z.array(businessSchema));

export const portalConfigSchema = z.object({
  name: z.string(),
  tagline2: z.string(),
  iacLine: z.string(),
  vision1: z.string(),
  vision2: z.string(),
  tagline: z.string(),
  videoId: z.string(),
});
export type PortalConfig = z.infer<typeof portalConfigSchema>;
export const portalConfigsSchema = z.record(z.string(), portalConfigSchema);

export const menuActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("directory"), category: z.string() }),
  z.object({ type: z.literal("file"), file: z.string() }),
  z.object({ type: z.literal("link"), href: z.string() }),
  z.object({ type: z.literal("external"), href: z.string() }),
  z.object({ type: z.literal("concerns-form") }),
  z.object({ type: z.literal("viability-calculator") }),
]);
export type MenuAction = z.infer<typeof menuActionSchema>;

export type MenuItem = { title: string; action?: MenuAction; children?: MenuItem[] };
export const menuItemSchema: z.ZodType<MenuItem> = z.lazy(() =>
  z.object({
    title: z.string(),
    action: menuActionSchema.optional(),
    children: z.array(menuItemSchema).optional(),
  }),
);
export const menusSchema = z.object({
  telecenter: z.array(menuItemSchema),
  directory: z.array(menuItemSchema),
  engagement: z.array(menuItemSchema),
});
export type Menus = z.infer<typeof menusSchema>;

export const contactSchema = z.object({
  name: z.string(),
  role: z.string(),
  phone: z.string(),
  email: z.string(),
});
export type Contact = z.infer<typeof contactSchema>;

export const concernOptionsSchema = z.object({
  areas: z.record(z.string(), z.array(z.string())),
  statuses: z.array(z.string()),
  fileAccept: z.string(),
});
export type ConcernOptions = z.infer<typeof concernOptionsSchema>;

export const viabilityGroupSchema = z.object({
  summary: z.string(),
  scores: z.record(z.string(), z.string()),
});
export const viabilityScoresSchema = z.object({
  source: z.string(),
  final: z.string(),
  groups: z.object({
    fundamentals: viabilityGroupSchema,
    relationships: viabilityGroupSchema,
    potential: viabilityGroupSchema,
  }),
});
export type ViabilityScores = z.infer<typeof viabilityScoresSchema>;

export const documentSchema = z.object({ title: z.string(), file: z.string() });
export type DocumentEntry = z.infer<typeof documentSchema> & { slug: string };
