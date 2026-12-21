/* eslint-env mocha */
const assert = require('assert')
const nbt = require('prismarine-nbt')
const Registry = require('..')

describe('pc dimension codec round-trip and segmented registries', () => {
  it('preserves dimension id/height and serializes valid NBT in writeDimensionCodec on 1.18.2', () => {
    const registry = Registry('1.18.2')
    const sampleCodec = nbt.comp({
      'minecraft:dimension_type': nbt.comp({
        type: nbt.string('minecraft:dimension_type'),
        value: nbt.list(nbt.comp([
          {
            name: nbt.string('minecraft:overworld'),
            id: nbt.int(0),
            element: nbt.comp({
              min_y: nbt.int(-64),
              height: nbt.int(384)
            })
          }
        ]))
      }),
      'minecraft:worldgen/biome': nbt.comp({
        type: nbt.string('minecraft:worldgen/biome'),
        value: nbt.list(nbt.comp([
          {
            name: nbt.string('minecraft:plains'),
            id: nbt.int(1),
            element: nbt.comp({
              category: nbt.string('plains'),
              precipitation: nbt.string('rain'),
              temperature: nbt.float(0.8),
              downfall: nbt.float(0.4),
              effects: nbt.comp({
                sky_color: nbt.int(7907327),
                grass_color_modifier: nbt.string('none')
              })
            })
          }
        ]))
      })
    })

    registry.loadDimensionCodec(sampleCodec)
    assert.strictEqual(registry.dimensionsByName.overworld.id, 0)
    assert.strictEqual(registry.dimensionsByName.overworld.minY, -64)
    assert.strictEqual(registry.dimensionsByName.overworld.height, 384)

    const reEncoded = registry.writeDimensionCodec()
    assert.strictEqual(reEncoded.value['minecraft:chat_type'], undefined)
    assert.ok(!('minecraft:chat_type' in reEncoded.value))
    // Must encode to uncompressed binary NBT without throwing on undefined/untyped tags
    const buf = nbt.writeUncompressed(reEncoded)
    assert.ok(Buffer.isBuffer(buf) && buf.length > 0)
  })

  it('handles 1.20.5+ segmented registry_data entries with null known-pack values', () => {
    const registry = Registry('1.21.4')
    registry.loadDimensionCodec({
      id: 'minecraft:dimension_type',
      entries: [
        { key: 'minecraft:overworld', value: null },
        {
          key: 'minecraft:custom_cave',
          value: nbt.comp({
            min_y: nbt.int(-128),
            height: nbt.int(512)
          })
        }
      ]
    })

    assert.strictEqual(registry.dimensionsById[1].name, 'custom_cave')
    assert.strictEqual(registry.dimensionsById[1].minY, -128)
    assert.strictEqual(registry.dimensionsById[1].height, 512)

    registry.loadDimensionCodec({
      id: 'minecraft:worldgen/biome',
      entries: [
        { key: 'minecraft:plains', value: null }
      ]
    })
    assert.strictEqual(registry.biomes[0].name, 'plains')

    const written = registry.writeDimensionCodec()
    assert.strictEqual(written['minecraft:dimension_type'].id, 'minecraft:dimension_type')
    assert.ok(written['minecraft:dimension_type'].entries.some(e => e.key === 'minecraft:custom_cave'))
  })
})
