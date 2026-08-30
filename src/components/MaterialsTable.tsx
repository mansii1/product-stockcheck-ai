import StatusBadge from "@/components/StatusBadge";
import type { MaterialCheck } from "@/lib/types";
import { formatQuantity } from "@/lib/units";

export default function MaterialsTable({
  materials,
}: {
  materials: MaterialCheck[];
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-6 py-4">
        <h2 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
          Required items vs inventory
        </h2>
      </div>

      {materials.length === 0 ? (
        <p className="px-6 py-8 text-sm text-slate-500">
          No required materials could be determined from this image.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs tracking-wide text-slate-500 uppercase">
                <th className="px-6 py-3 font-semibold">Item</th>
                <th className="px-6 py-3 font-semibold">Required</th>
                <th className="px-6 py-3 font-semibold">Available</th>
                <th className="px-6 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {materials.map((material, index) => (
                <tr key={`${material.name}-${index}`} className="align-top">
                  <td className="px-6 py-4">
                    <p className="font-medium text-slate-900">{material.name}</p>
                    {material.note && (
                      <p className="mt-1 text-xs text-slate-500">
                        {material.note}
                      </p>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-slate-700">
                    {formatQuantity(
                      material.requiredQuantity,
                      material.requiredUnit,
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-slate-700">
                    {material.availableQuantity === null ? (
                      <span className="text-slate-400">Not in inventory</span>
                    ) : (
                      formatQuantity(
                        material.availableQuantity,
                        material.availableUnit ?? material.requiredUnit,
                      )
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={material.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
