type AssetMap = Record<string, string>;

type AssetKind = "image" | "pdf";
type CoverStrategy = "explicit-cover" | "first-image" | "deterministic-image";

export interface PortfolioAsset {
  id: string;
  title: string;
  kind: AssetKind;
  url: string;
  fileName: string;
}

export interface PortfolioProjectContent {
  id: string;
  title: string;
  cover: PortfolioAsset;
  images: PortfolioAsset[];
  pdfs: PortfolioAsset[];
}

const archImageModules = import.meta.glob(
  "../../Web Portfolio/1Arch/*/*.{png,jpg,jpeg,JPG,JPEG,webp,WEBP,gif,GIF}",
  {
    eager: true,
    import: "default",
    query: "?url",
  },
) as AssetMap;

const archPdfModules = import.meta.glob("../../Web Portfolio/1Arch/*/*.{pdf,PDF}", {
  eager: true,
  import: "default",
  query: "?url",
}) as AssetMap;

const competitionImageModules = import.meta.glob(
  "../../Web Portfolio/2Competition/*/*.{png,jpg,jpeg,JPG,JPEG,webp,WEBP,gif,GIF}",
  {
    eager: true,
    import: "default",
    query: "?url",
  },
) as AssetMap;

const competitionPdfModules = import.meta.glob(
  "../../Web Portfolio/2Competition/*/*.{pdf,PDF}",
  {
    eager: true,
    import: "default",
    query: "?url",
  },
) as AssetMap;

const brandingImageModules = import.meta.glob(
  "../../Web Portfolio/3Branding/*/*.{png,jpg,jpeg,JPG,JPEG,webp,WEBP,gif,GIF}",
  {
    eager: true,
    import: "default",
    query: "?url",
  },
) as AssetMap;

const brandingPdfModules = import.meta.glob(
  "../../Web Portfolio/3Branding/*/*.{pdf,PDF}",
  {
    eager: true,
    import: "default",
    query: "?url",
  },
) as AssetMap;

const certificateImageModules = import.meta.glob(
  "../../Web Portfolio/4Certificate/*.{png,jpg,jpeg,JPG,JPEG,webp,WEBP,gif,GIF}",
  {
    eager: true,
    import: "default",
    query: "?url",
  },
) as AssetMap;

const marketingImageModules = import.meta.glob(
  "../../Web Portfolio/5Marketing/*/*.{png,jpg,jpeg,JPG,JPEG,webp,WEBP,gif,GIF}",
  {
    eager: true,
    import: "default",
    query: "?url",
  },
) as AssetMap;

const photographyImageModules = import.meta.glob(
  "../../Web Portfolio/6Photography/*/*.{png,jpg,jpeg,JPG,JPEG,webp,WEBP,gif,GIF}",
  {
    eager: true,
    import: "default",
    query: "?url",
  },
) as AssetMap;

const drawingImageModules = import.meta.glob(
  "../../Web Portfolio/7Drawing/*/*.{png,jpg,jpeg,JPG,JPEG,webp,WEBP,gif,GIF}",
  {
    eager: true,
    import: "default",
    query: "?url",
  },
) as AssetMap;

const drawingPdfModules = import.meta.glob("../../Web Portfolio/7Drawing/*/*.{pdf,PDF}", {
  eager: true,
  import: "default",
  query: "?url",
}) as AssetMap;

const aboutMeImageModules = import.meta.glob(
  "../../Web Portfolio/8About me/*.{png,jpg,jpeg,JPG,JPEG,webp,WEBP,gif,GIF}",
  {
    eager: true,
    import: "default",
    query: "?url",
  },
) as AssetMap;

const aboutMeCertificatePdfModules = import.meta.glob(
  "../../Web Portfolio/8About me/certificate/*.{pdf,PDF}",
  {
    eager: true,
    import: "default",
    query: "?url",
  },
) as AssetMap;

function getFolderName(filePath: string): string {
  const segments = filePath.split("/");
  return segments[segments.length - 2] ?? "";
}

function getFileName(filePath: string): string {
  const segments = filePath.split("/");
  return segments[segments.length - 1] ?? "";
}

function normalizeId(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "");
}

function stripExtension(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, "");
}

function toNaturalOrder(a: string, b: string): number {
  return a.localeCompare(b, undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

function createAsset(filePath: string, url: string, kind: AssetKind): PortfolioAsset {
  const fileName = getFileName(filePath);
  return {
    id: normalizeId(`${getFolderName(filePath)}-${fileName}`),
    title: stripExtension(fileName),
    kind,
    url,
    fileName,
  };
}

function deterministicIndex(seed: string, length: number): number {
  if (length <= 1) {
    return 0;
  }

  let total = 0;
  for (let index = 0; index < seed.length; index += 1) {
    total = (total * 31 + seed.charCodeAt(index)) % 2147483647;
  }

  return total % length;
}

function selectCover(
  folderName: string,
  images: PortfolioAsset[],
  pdfs: PortfolioAsset[],
  strategy: CoverStrategy,
): PortfolioAsset | null {
  if (strategy === "explicit-cover") {
    const explicitCover =
      images.find((image) => image.fileName.toLowerCase().includes("cover")) ?? images[0];
    return explicitCover ?? pdfs[0] ?? null;
  }

  if (strategy === "deterministic-image") {
    if (images.length > 0) {
      return images[deterministicIndex(folderName, images.length)] ?? images[0];
    }
    return pdfs[0] ?? null;
  }

  return images[0] ?? pdfs[0] ?? null;
}

function buildProjects({
  imageModules,
  pdfModules,
  coverStrategy,
  removeExplicitCoverFromGallery = false,
}: {
  imageModules: AssetMap;
  pdfModules: AssetMap;
  coverStrategy: CoverStrategy;
  removeExplicitCoverFromGallery?: boolean;
}): PortfolioProjectContent[] {
  const projectMap = new Map<
    string,
    {
      title: string;
      images: PortfolioAsset[];
      pdfs: PortfolioAsset[];
    }
  >();

  Object.entries(imageModules).forEach(([filePath, url]) => {
    const folderName = getFolderName(filePath);
    const project =
      projectMap.get(folderName) ?? {
        title: folderName,
        images: [],
        pdfs: [],
      };

    project.images.push(createAsset(filePath, url, "image"));
    projectMap.set(folderName, project);
  });

  Object.entries(pdfModules).forEach(([filePath, url]) => {
    const folderName = getFolderName(filePath);
    const project =
      projectMap.get(folderName) ?? {
        title: folderName,
        images: [],
        pdfs: [],
      };

    project.pdfs.push(createAsset(filePath, url, "pdf"));
    projectMap.set(folderName, project);
  });

  return Array.from(projectMap.values())
    .map((project) => {
      const sortedImages = [...project.images].sort((a, b) =>
        toNaturalOrder(a.fileName, b.fileName),
      );
      const sortedPdfs = [...project.pdfs].sort((a, b) =>
        toNaturalOrder(a.fileName, b.fileName),
      );
      const cover = selectCover(project.title, sortedImages, sortedPdfs, coverStrategy);

      if (!cover) {
        return null;
      }

      const images =
        removeExplicitCoverFromGallery && coverStrategy === "explicit-cover"
          ? sortedImages.filter((image) => image.id !== cover.id)
          : sortedImages;

      return {
        id: normalizeId(project.title),
        title: project.title,
        cover,
        images,
        pdfs: sortedPdfs,
      };
    })
    .filter((project): project is PortfolioProjectContent => Boolean(project))
    .sort((a, b) => toNaturalOrder(a.title, b.title));
}

export const ARCHITECTURE_PROJECTS = buildProjects({
  imageModules: archImageModules,
  pdfModules: archPdfModules,
  coverStrategy: "explicit-cover",
  removeExplicitCoverFromGallery: true,
});

export const COMPETITION_PROJECTS = buildProjects({
  imageModules: competitionImageModules,
  pdfModules: competitionPdfModules,
  coverStrategy: "explicit-cover",
  removeExplicitCoverFromGallery: true,
});

export const BRANDING_PROJECTS = buildProjects({
  imageModules: brandingImageModules,
  pdfModules: brandingPdfModules,
  coverStrategy: "explicit-cover",
  removeExplicitCoverFromGallery: true,
});

export const CERTIFICATE_IMAGES = Object.entries(certificateImageModules)
  .map(([filePath, url]) => createAsset(filePath, url, "image"))
  .sort((a, b) => toNaturalOrder(a.fileName, b.fileName));

export const MARKETING_PROJECTS = buildProjects({
  imageModules: marketingImageModules,
  pdfModules: {},
  coverStrategy: "explicit-cover",
  removeExplicitCoverFromGallery: true,
});

export const PHOTOGRAPHY_PROJECTS = buildProjects({
  imageModules: photographyImageModules,
  pdfModules: {},
  coverStrategy: "deterministic-image",
});

export const BEIJING_14_PHOTOGRAPHY_IMAGE =
  Object.entries(photographyImageModules)
    .find(([filePath]) => filePath.includes("/BEIJING 2019/14."))
    ?.[1] ?? null;

export const DRAWING_PROJECTS = buildProjects({
  imageModules: drawingImageModules,
  pdfModules: drawingPdfModules,
  coverStrategy: "explicit-cover",
  removeExplicitCoverFromGallery: true,
}).map((project) => ({
  ...project,
  images: project.images.filter((image) => !image.fileName.toLowerCase().includes("pic")),
}));

const DRAWING_PIC_IMAGES = Object.entries(drawingImageModules)
  .map(([filePath, url]) => createAsset(filePath, url, "image"))
  .filter((asset) => asset.fileName.toLowerCase().includes("pic"))
  .sort((a, b) => toNaturalOrder(a.fileName, b.fileName));

export const DRAWING_HERO_IMAGES = [
  ...DRAWING_PIC_IMAGES,
  ...DRAWING_PROJECTS.map((project) => project.cover),
].filter(
  (asset, index, assets) => assets.findIndex((item) => item.url === asset.url) === index,
);

const ABOUT_ME_ASSETS = Object.entries(aboutMeImageModules)
  .map(([filePath, url]) => createAsset(filePath, url, "image"))
  .sort((a, b) => toNaturalOrder(a.fileName, b.fileName));

export const ABOUT_ME_CV_IMAGES = ABOUT_ME_ASSETS.filter((asset) =>
  asset.fileName.toLowerCase().includes("cv"),
);

export const ABOUT_ME_PROFILE_IMAGE =
  ABOUT_ME_ASSETS.find((asset) => asset.fileName.toLowerCase().includes("me")) ??
  ABOUT_ME_ASSETS[0] ??
  null;

export const ABOUT_ME_CERTIFICATE_PDFS = Object.entries(aboutMeCertificatePdfModules)
  .map(([filePath, url]) => createAsset(filePath, url, "pdf"))
  .sort((a, b) => toNaturalOrder(a.fileName, b.fileName));
