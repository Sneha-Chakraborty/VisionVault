import React, { useState } from "react";
import { Tag, Plus } from "lucide-react";
import { classNames } from "../../lib/utils";

export default function CategoryPicker({ label, categories, value, onChange, addCategory }) {
  const [newCat, setNewCat] = useState("");
  const toggle = (c) => {
    const set = new Set(value);
    if (set.has(c)) set.delete(c); else set.add(c);
    onChange(Array.from(set));
  };
  return (
    <div className="bg-white border border-neutral-200 rounded-2xl p-4">
      {label && <div className="text-sm font-medium mb-2 flex items-center gap-2"><Tag className="size-4" /> {label}</div>}
      <div className="flex flex-wrap gap-2">
        {categories.map(c => (
          <button key={c} onClick={()=>toggle(c)} className={classNames(
            "px-3 py-1.5 rounded-full text-sm border",
            value.includes(c) ? "bg-black text-white border-black" : "bg-neutral-50 hover:bg-neutral-100 border-neutral-300"
          )}>{c}</button>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <input value={newCat} onChange={(e)=>setNewCat(e.target.value)} placeholder="New category" className="flex-1 bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-sm" />
        <button onClick={()=>{ addCategory(newCat); setNewCat(""); }} className="px-3 py-2 rounded-xl bg-neutral-900 text-white text-sm"><Plus className="size-4 inline" /> Add</button>
      </div>
    </div>
  );
}