const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { createRequire } = require("node:module");
function createDatabase(initial = {}) {
  let state = structuredClone(initial);
  let queue = Promise.resolve();
  let failure = null;
  function api(store, transactional = false) {
    return {
      collection(name) {
        const collection = {
          doc(id) {
            return {
              async get() {
                if (!store[name]?.[id]) throw Object.assign(new Error(`cannot find document with _id ${id}`), { errCode: -1 });
                return { data: { ...structuredClone(store[name][id]), _id: id } };
              },
              async set({ data }) {
                if (failure?.(name, id, transactional)) { failure = null; throw new Error("injected storage failure"); }
                store[name] ||= {};
                store[name][id] = structuredClone(data);
              },
              async update({ data }) {
                if (failure?.(name, id, transactional)) { failure = null; throw new Error("injected storage failure"); }
                if (!store[name]?.[id]) throw new Error("document does not exist");
                store[name][id] = { ...store[name][id], ...structuredClone(data) };
              },
            };
          },
          where(filter) { return query(filter); },
          orderBy(field, direction) { return query({}).orderBy(field, direction); },
          get() { return query({}).get(); },
          async add({ data }) {
            const id = `auto_${Object.keys(store[name] || {}).length + 1}`;
            if (failure?.(name, id, transactional)) { failure = null; throw new Error("injected storage failure"); }
            store[name] ||= {};
            store[name][id] = structuredClone(data);
            return { _id: id };
          },
        };
        function query(filter) {
          let max = Infinity, order = [];
          const value = {
            orderBy(field, direction) { order.push([field, direction]); return value; },
            limit(n) { max = n; return value; },
            async get() {
              let rows = Object.entries(store[name] || {}).map(([id, item]) => ({ ...structuredClone(item), _id: id }));
              rows = rows.filter((item) => Object.entries(filter).every(([key, expected]) => {
                if (expected?.operator === "gte") return item[key] >= expected.value;
                if (expected?.operator === "in") return expected.value.includes(item[key]);
                return item[key] === expected;
              }));
              rows.sort((a, b) => {
                for (const [field, direction] of order) {
                  if (a[field] !== b[field]) return (a[field] > b[field] ? 1 : -1) * (direction === "desc" ? -1 : 1);
                }
                return 0;
              });
              return { data: rows.slice(0, max) };
            },
          };
          return value;
        }
        return collection;
      },
    };
  }
  const db = {
    collection: (name) => api(state).collection(name),
    command: { gte: (value) => ({ operator: "gte", value }), in: (value) => ({ operator: "in", value }) },
    serverDate: () => Date.now(),
    createCollection: async () => {},
    runTransaction(callback) {
      const run = queue.then(async () => {
        const draft = structuredClone(state);
        const result = await callback(api(draft, true));
        state = draft;
        return result;
      });
      queue = run.catch(() => {});
      return run;
    },
  };
  return { db, snapshot: () => structuredClone(state), failOnce: (predicate) => { failure = predicate; } };
}
function loadFunction(name, cloud) {
  const filename = path.resolve(__dirname, "../../cloudfunctions", name, "index.js");
  const realRequire = createRequire(filename);
  const exports = {};
  vm.runInNewContext(fs.readFileSync(filename, "utf8"), {
    exports, require: (id) => id === "wx-server-sdk" ? cloud : realRequire(id),
    console: { warn() {}, error() {} }, Date, process,
  }, { filename });
  return exports.main;
}
module.exports = { createDatabase, loadFunction };
