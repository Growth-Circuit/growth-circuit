import { describe, expect, it, vi } from "vitest";
import {
  fetchLiveJobsDataset,
  formatLiveJobSalary,
  liveJobCategoryLabel,
  liveJobsItemListJsonLd,
  liveJobWorkplaceLabel,
  normalizeCountries,
  parseLiveJobsDataset,
  summarizeLiveJobs,
} from "./live-jobs";

const samplePayload = {
  schema_version: 1,
  generated_at: "2026-12-22T10:19:36Z",
  run_date: "2026-12-22",
  count: 3,
  categories: ["marketing_engineering", "gtm_engineering", "content_engineering"],
  jobs: [
    {
      id: "gcj_1",
      title: "Marketing Engineer",
      company: "Profound",
      location: "New York, NY, US",
      remote: false,
      workplace: "onsite",
      apply_url: "https://jobs.ashbyhq.com/Profound/1",
      source: "marketingengineer.jobs",
      source_url: "https://marketingengineer.jobs/role/1",
      posted_at: "2026-12-21",
      first_seen: "2026-12-22",
      last_seen: "2026-12-22",
      category: "marketing_engineering",
      salary: { min: 140000, max: 220000, currency: "USD", period: "year" },
      employment_type: "full_time",
      curated: true,
      status: "live",
      is_nyc: true,
      cities: ["New York"],
      country: "US",
    },
    {
      id: "gcj_2",
      title: "Senior GTM Data Engineer",
      company: "Spring Health",
      location: "Remote",
      remote: true,
      workplace: "remote",
      apply_url: "https://boards.greenhouse.io/springhealth/2",
      source: "ats:greenhouse",
      source_url: null,
      posted_at: "2026-12-20",
      first_seen: "2026-12-22",
      last_seen: "2026-12-22",
      category: "gtm_engineering",
      salary: { min: 159100, max: 175000, currency: "USD", period: "year" },
      employment_type: "full_time",
      curated: false,
      status: "live",
      is_nyc: false,
      cities: [],
      country: ["CA", "US"],
    },
    {
      id: "gcj_3",
      title: "Marketing Growth Engineer",
      company: "Lovable",
      location: "London, LND, GB",
      remote: false,
      workplace: "hybrid",
      apply_url: "https://jobs.ashbyhq.com/lovable/3",
      source: "marketingengineer.jobs",
      source_url: null,
      posted_at: "2026-12-19",
      first_seen: "2026-12-22",
      last_seen: "2026-12-22",
      category: "marketing_engineering",
      salary: null,
      employment_type: "full_time",
      curated: true,
      status: "live",
      is_nyc: false,
      cities: ["London"],
      country: "GB",
    },
  ],
};

describe("live-jobs loader", () => {
  it("validates the public Growth-Circuit/jobs schema including array and string country fields", () => {
    const dataset = parseLiveJobsDataset(samplePayload);
    expect(dataset).not.toBeNull();
    expect(dataset?.jobs).toHaveLength(3);
    expect(normalizeCountries(dataset!.jobs[0].country)).toEqual(["US"]);
    expect(normalizeCountries(dataset!.jobs[1].country)).toEqual(["CA", "US"]);
  });

  it("formats categories, workplace badges, and compact salaries without dashes", () => {
    expect(liveJobCategoryLabel("marketing_engineering")).toBe("Marketing Engineer");
    expect(liveJobCategoryLabel("content_engineering")).toBe("Content Engineer");
    expect(liveJobWorkplaceLabel({ workplace: "onsite", remote: false })).toBe("On-site");
    expect(liveJobWorkplaceLabel({ workplace: "hybrid", remote: false })).toBe("Hybrid");
    expect(liveJobWorkplaceLabel({ workplace: "remote", remote: true })).toBe("Remote");
    expect(formatLiveJobSalary({ min: 140000, max: 220000, currency: "USD", period: "year" })).toBe("$140K to $220K");
    expect(formatLiveJobSalary({ min: 159100, max: 175000, currency: "USD", period: "year" })).toBe("$159.1K to $175K");
    expect(formatLiveJobSalary(null)).toBe("Not listed");
  });

  it("summarizes live counts and builds ItemList/JobPosting JSON-LD", () => {
    const dataset = parseLiveJobsDataset(samplePayload)!;
    const summary = summarizeLiveJobs(dataset);
    expect(summary).toEqual({
      totalCount: 3,
      nycCount: 1,
      remoteCount: 1,
      salaryCount: 2,
      usdMin: 140000,
      usdMax: 220000,
      nycUsdMin: 140000,
      nycUsdMax: 220000,
    });

    const jsonLd = liveJobsItemListJsonLd(dataset);
    expect(jsonLd["@type"]).toBe("ItemList");
    expect(jsonLd.itemListElement).toHaveLength(3);
    expect(jsonLd.itemListElement[0].item["@type"]).toBe("JobPosting");
    expect(jsonLd.itemListElement[0].item.baseSalary?.value.minValue).toBe(140000);
    expect(jsonLd.itemListElement[1].item.jobLocationType).toBe("TELECOMMUTE");
  });

  it("pairs each city with its own country", () => {
    const [job] = parseLiveJobsDataset(samplePayload)!.jobs;
    const item = (extra: object) => liveJobsItemListJsonLd({ ...parseLiveJobsDataset(samplePayload)!, jobs: [{ ...job, ...extra }] }).itemListElement[0].item;
    const addresses = (extra: object) => item(extra).jobLocation?.map(({ address }) => [address.addressLocality, address.addressCountry]);
    const both = { cities: ["New York", "London"], country: ["GB", "US"] };
    expect(addresses({ ...both, places: [{ city: "New York", country: "US" }, { city: "London", country: "GB" }] })).toEqual([["New York", "US"], ["London", "GB"]]);
    expect(addresses(both)).toEqual([["New York", undefined], ["London", undefined]]);

    const remote = item({ remote: true, workplace: "remote", places: [{ city: "San Mateo", country: "US" }, { city: null, country: "US" }, { city: null, country: "CA" }] });
    expect(remote.jobLocation).toHaveLength(1);
    expect(remote.applicantLocationRequirements?.map(({ name }) => name)).toEqual(["US", "CA"]);
  });

  it("returns null gracefully when the upstream feed fails or returns invalid data", async () => {
    const failed = await fetchLiveJobsDataset(async () => new Response("nope", { status: 503 }), 0);
    expect(failed).toBeNull();

    const invalid = await fetchLiveJobsDataset(async () => Response.json({ schema_version: 99 }));
    expect(invalid).toBeNull();

    const ok = await fetchLiveJobsDataset(async () => Response.json(samplePayload));
    expect(ok?.jobs).toHaveLength(3);
  });

  it("tries again when a request fails", async () => {
    const flaky = vi.fn<typeof fetch>()
      .mockRejectedValueOnce(new Error("timeout"))
      .mockResolvedValueOnce(new Response("nope", { status: 503 }))
      .mockResolvedValueOnce(Response.json(samplePayload));
    expect((await fetchLiveJobsDataset(flaky, 0))?.jobs).toHaveLength(3);
    expect(flaky).toHaveBeenCalledTimes(3);
  });
});
