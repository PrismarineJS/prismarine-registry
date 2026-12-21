const nbt = require('prismarine-nbt')

module.exports = {
  networkBiomesToMcDataSchema (biome, staticData) {
    const name = biome.name.replace('minecraft:', '')
    const equivalent = staticData.biomesByName[name]
    return Object.assign(biome.element, {
      ...equivalent,
      id: biome.id,
      name,
      category: biome.element.category,
      temperature: biome.element.temperature,
      depth: biome.element.depth,
      scale: biome.element.scale,
      precipitation: biome.element.precipitation,
      rainfall: biome.element.downfall
    })
  },

  mcDataSchemaToNetworkBiomes (dynBiomeData, staticData) {
    const ret = []

    if (!dynBiomeData) {
      for (const biome of staticData.biomesArray) {
        ret.push({
          name: nbt.string('minecraft:' + biome.name),
          id: nbt.int(biome.id),
          element: nbt.comp({
            depth: nbt.float(biome.depth ?? 0),
            scale: nbt.float(biome.scale ?? 0),
            category: nbt.string(biome.category ?? 'none'),
            temperature: nbt.float(biome.temperature ?? 0.5),
            precipitation: nbt.string(biome.precipitation ?? 'none'),
            downfall: nbt.float(biome.rainfall ?? 0.5),
            effects: nbt.comp({
              // TODO: we need to add more data to static biomes.json
              sky_color: nbt.int(biome.color ?? 0)
            })
          })
        })
      }
    } else {
      for (const biome of dynBiomeData) {
        const effectsComp = {}
        for (const [k, v] of Object.entries(biome.effects || {})) {
          if (k === 'mood_sound') continue
          if (typeof v === 'number' && Number.isInteger(v)) {
            effectsComp[k] = nbt.int(v)
          } else if (typeof v === 'string') {
            effectsComp[k] = nbt.string(v)
          }
        }
        if (biome.effects?.mood_sound) {
          effectsComp.mood_sound = nbt.comp({
            tick_delay: nbt.int(biome.effects.mood_sound.tick_delay),
            offset: nbt.double(biome.effects.mood_sound.offset),
            sound: nbt.string(biome.effects.mood_sound.sound),
            block_search_extent: nbt.int(biome.effects.mood_sound.block_search_extent)
          })
        }
        const elemComp = {
          temperature: nbt.float(biome.temperature ?? 0.5),
          downfall: nbt.float(biome.rainfall ?? biome.downfall ?? 0.5),
          effects: nbt.comp(effectsComp)
        }
        if (biome.depth !== undefined) elemComp.depth = nbt.float(biome.depth)
        if (biome.scale !== undefined) elemComp.scale = nbt.float(biome.scale)
        if (biome.category !== undefined) elemComp.category = nbt.string(biome.category)
        if (biome.precipitation !== undefined) elemComp.precipitation = nbt.string(biome.precipitation)
        if (biome.has_precipitation !== undefined) elemComp.has_precipitation = nbt.byte(biome.has_precipitation ? 1 : 0)

        ret.push({
          name: nbt.string(biome.name.startsWith('minecraft:') ? biome.name : 'minecraft:' + biome.name),
          id: nbt.int(biome.id),
          element: nbt.comp(elemComp)
        })
      }
    }

    return ret
  }
}
