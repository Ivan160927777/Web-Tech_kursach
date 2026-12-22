const prisma = require("./prisma");

function getAll(ownerId, filters = {}) {
    const where = { ownerId };
    if (filters.q) {
        where.OR = [
            { title: { contains: filters.q } },
            { description: { contains: filters.q } }
        ];
    }
    if (filters.level && filters.level !== "all") {where.level = filters.level;}
    if (filters.status === "published") {where.published = true;}
    if (filters.status === "draft") {where.published = false;}
    return prisma.course.findMany({
        where,
        orderBy: { id: "asc" },
        skip: filters.offset,
        take: filters.limit
    });
}
function getById(id, ownerId) {
    return prisma.course.findFirst({ where: { id, ownerId } });
}
function create(data, ownerId) {
    return prisma.course.create({ data: { ...data, ownerId } });
}
async function update(id, ownerId, data) {
    const result = await prisma.course.updateMany({
        where: { id, ownerId },
        data: {
            title: data.title,
            description: data.description,
            level: data.level,
            published: data.published,
        },
    });

    if (!result.count) {return null;}

    return getById(id, ownerId);
}
// async function update(id, ownerId, data) {
//     const result = await prisma.course.updateMany({ where: { id, ownerId }, data });
//     if (!result.count) return null;
//     return getById(id, ownerId);
// }
async function remove(id, ownerId) {
    const result = await prisma.course.deleteMany({ where: { id, ownerId } });
    return result.count > 0;
}
module.exports = { getAll, getById, create, update, remove };
