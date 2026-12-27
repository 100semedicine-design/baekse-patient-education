// 관리 화면 자료 저장소.
// R2 버킷(BUCKET)이 연결되어 있으면 그대로 쓰고, 없으면 Workers KV(LIBRARY)를
// R2와 같은 모양(get/put/list/delete)으로 감싸서 씁니다. KV는 별도 결제 등록 없이 무료로 쓸 수 있습니다.
export function libraryStorage(env) {
  if (env.BUCKET) return env.BUCKET;
  if (env.LIBRARY) return kvBucket(env.LIBRARY);
  return null;
}

function kvBucket(kv) {
  return {
    async get(key) {
      const { value, metadata } = await kv.getWithMetadata(key, 'arrayBuffer');
      if (value === null) return null;
      return {
        get body() { return new Blob([value]).stream(); },
        json: async () => JSON.parse(new TextDecoder().decode(value)),
        httpMetadata: metadata?.httpMetadata || {}
      };
    },
    async put(key, value, options = {}) {
      const data = value instanceof ReadableStream ? await new Response(value).arrayBuffer() : value;
      await kv.put(key, data, { metadata: { httpMetadata: options.httpMetadata || {} } });
    },
    async list({ prefix, cursor } = {}) {
      const page = await kv.list({ prefix, cursor });
      return {
        objects: page.keys.map(({ name }) => ({ key: name })),
        truncated: !page.list_complete,
        cursor: page.list_complete ? undefined : page.cursor
      };
    },
    async delete(key) {
      await kv.delete(key);
    }
  };
}
