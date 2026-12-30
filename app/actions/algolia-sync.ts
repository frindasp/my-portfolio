"use server"

import { PrismaClient } from "@prisma/client"
import { algoliaClient } from "@/lib/algolia"

const prisma = new PrismaClient()
const INDEX_NAME = "portfolio_search"

export async function syncToAlgolia() {
  try {
    // 1. Fetch Porfolios with their Tags and Experience
    const portfolios = await prisma.portfolio.findMany({
      where: { isPublished: true },
      include: {
        tags: true,
        experience: true,
        images: {
          where: { isLogo: true },
          take: 1
        }
      }
    })

    // 2. Fetch Experiences separately (if they want to search experiences directly too)
    const experiences = await prisma.experience.findMany({
      where: { isActive: true },
      include: {
        skills: true
      }
    })

    const [drafts, hidden] = await Promise.all([
      prisma.portfolio.findMany({ where: { isPublished: false }, select: { id: true } }),
      prisma.experience.findMany({ where: { isActive: false }, select: { id: true } }),
    ])

    const records: any[] = []

    // Map Portfolios to Algolia records
    portfolios.forEach(p => {
      records.push({
        objectID: `portfolio-${p.id}`,
        id: p.id,
        type: "portfolio",
        title: p.title,
        description: p.description,
        tags: p.tags.map(t => t.name),
        company: p.experience?.company || "",
        role: p.experience?.role || "",
        image: p.images[0]?.url || "",
        url: `/portfolio/${p.id}`,
        isProtected: false
      })
    })

    // Map Experiences to Algolia records
    experiences.forEach(e => {
      records.push({
        objectID: `experience-${e.id}`,
        id: e.id,
        type: "experience",
        title: `${e.role} at ${e.company}`,
        description: Array.isArray(e.description) ? e.description.join(" ") : "",
        tags: e.skills.map(s => s.name),
        company: e.company,
        role: e.role,
        url: `/about`, // Or /experience/${e.id} if you have that page
        isProtected: false
      })
    })

    // 2b. Add Application Routes (Public & Protected)
    const appRoutes = [
      { id: "home", title: "Home", description: "Halaman utama portfolio", url: "/", isProtected: false },
      { id: "about", title: "About", description: "Tentang saya dan pengalaman kerja", url: "/about", isProtected: false },
      { id: "experience", title: "Experience", description: "Daftar pengalaman kerja", url: "/experience", isProtected: false },
      { id: "portfolio", title: "Portfolio", description: "Daftar proyek dan karya", url: "/portfolio", isProtected: false },
      { id: "contact", title: "Contact", description: "Hubungi saya", url: "/contact", isProtected: false },
      { id: "login", title: "Login", description: "Masuk ke akun Anda", url: "/login", isProtected: false },
      { id: "dashboard", title: "Dashboard", description: "Dashboard pengguna", url: "/dashboard", isProtected: true },
      { id: "dashboard-settings-password", title: "Password Settings", description: "Ubah atau buat password akun", url: "/dashboard/settings/password", isProtected: true },
      { id: "dashboard-settings-avatar", title: "Avatar Settings", description: "Ubah foto profil akun", url: "/dashboard/settings/avatar", isProtected: true },
      { id: "dashboard-messages", title: "Messages", description: "Pesan dan percakapan", url: "/dashboard/messages", isProtected: true },
    ]

    appRoutes.forEach(r => {
      records.push({
        objectID: `route-${r.id}`,
        id: r.id,
        type: "route",
        title: r.title,
        description: r.description,
        url: r.url,
        isProtected: r.isProtected
      })
    })

    // 3. Configure faceting for isProtected and save to Algolia
    await algoliaClient.setSettings({
      indexName: INDEX_NAME,
      indexSettings: {
        attributesForFaceting: ["filterOnly(isProtected)"]
      }
    })
    // Use saveObjects (plural) for batch update
    await algoliaClient.saveObjects({
      indexName: INDEX_NAME,
      objects: records
    })
    // An earlier sync may have put them in the public index.
    await algoliaClient.deleteObjects({
      indexName: INDEX_NAME,
      objectIDs: [...drafts.map(p => `portfolio-${p.id}`), ...hidden.map(e => `experience-${e.id}`)]
    })

    return { success: true, count: records.length }
  } catch (error) {
    console.error("Algolia sync error:", error)
    return { success: false, error: String(error) }
  }
}
