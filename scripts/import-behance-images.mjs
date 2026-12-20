// Imports the images of a Behance project saved from Chrome ("Webpage, Complete").
// node --env-file=.env scripts/import-behance-images.mjs "<saved page>.html" [--write]
import { createReadStream, existsSync, readFileSync } from "node:fs"
import path from "node:path"
import ImageKit from "@imagekit/nodejs"
import { PrismaClient } from "@prisma/client"

const [file, flag] = process.argv.slice(2)
if (!file) throw new Error("Pass the path of the saved Behance page")

const html = readFileSync(file, "utf8")
const projectId = html.match(/saved from url=\(\d+\)https:\/\/www\.behance\.net\/gallery\/(\d+)/)?.[1]
if (!projectId) throw new Error("No Behance project id in this page")

// The file name carries the project id, which leaves out avatars and other projects' covers.
// Only the gallery itself links to project_modules; the project's own small cover does not.
const names = [
  ...new Set(
    [...html.matchAll(/<img[^>]*\ssrc="[^"]*_files\/([^"/]+)"/g)]
      .map((m) => decodeURIComponent(m[1]))
      .filter((name) => name.includes(`${projectId}.`) && new RegExp(`project_modules/[^/]+/${RegExp.escape(name)}`).test(html))
  ),
]
const files = names.map((name) => path.join(file.replace(/\.html?$/, "_files"), name))
const missing = files.filter((f) => !existsSync(f))
if (!files.length || missing.length) throw new Error(`Found ${files.length} images, missing: ${missing}`)

const prisma = new PrismaClient()
const imagekit = new ImageKit({ privateKey: process.env.IMAGEKIT_PRIVATE_KEY })
const uploaded = []
try {
  const portfolio = await prisma.portfolio.findFirstOrThrow({
    where: { behanceUrl: { contains: `/gallery/${projectId}/` } },
    include: { _count: { select: { images: true } } },
  })
  console.log(`${portfolio.title} (${portfolio.id}): ${files.length} images found, ${portfolio._count.images} in the database`)
  if (portfolio._count.images) throw new Error("This project already has images; nothing imported")

  if (flag === "--write") {
    for (const [order, f] of files.entries()) {
      const res = await imagekit.files.upload({
        file: createReadStream(f),
        fileName: `behance-${projectId}-${String(order + 1).padStart(2, "0")}${path.extname(f)}`,
        folder: "/portfolio",
        useUniqueFileName: true,
      })
      uploaded.push({ url: res.url, fileId: res.fileId, source: "imagekit", order, portfolioId: portfolio.id })
      console.log(`${order + 1}/${files.length} ${res.url}`)
    }
    await prisma.portfolioImage.createMany({ data: uploaded })
    console.log(`Saved ${uploaded.length} images`)
  }
} catch (error) {
  // Nothing reached the database, so do not leave orphans in ImageKit.
  for (const { fileId } of uploaded) await imagekit.files.delete(fileId).catch(() => console.error(`Not removed: ${fileId}`))
  throw error
} finally {
  await prisma.$disconnect()
}
