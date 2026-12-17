import type { Person } from "../../service/hospital/contracts";
import PhotoLink from "../../service/Setups/photoSetup";
import type { ReactElement } from "react";
import { formatMemberId } from "../../service/hospital/memberDirectory";
import { LuArrowUpRight } from "react-icons/lu";

interface EnfantProps {
  enfant: Person;
  show: (status: "enfant", photo: string) => void;
  showModal: () => void;
  consult: (id: string) => void;
  canConsult?: boolean;
}

export default function EnfantsState({
  enfant,
  show,
  showModal,
  consult,
  canConsult = false,
}: EnfantProps): ReactElement {
  const fullname = `${enfant.noms} ${enfant.prenoms}`;
  return (
    <div
      key={enfant.identifiant ?? ""}
      aria-label={enfant.prenoms}
      className="flex gap-2 items-center-safe"
    >
      <span className="contact-icon rounded-2xl overflow-hidden">
        {enfant.photo ? (
          <img
            src={enfant.photo ? PhotoLink("enfant", enfant.photo) : ""}
            alt={enfant.noms?.slice(0, 1)}
            className="w-full h-full flex items-center-safe cursor-pointer 
            justify-center-safe font-black text-2xl object-cover"
            onClick={() => enfant.photo && show("enfant", enfant.photo)}
          />
        ) : (
          <span aria-label="Sans photo">{enfant.noms?.slice(0, 1) || "E"}</span>
        )}
      </span>
      <span className="flex justify-between w-full items-center-safe">
        <span className="flex flex-col">
          <button
            className="group flex cursor-pointer flex-col items-start border-none 
            bg-transparent p-1 text-slate-700 transition-colors hover:text-green-800"
            onClick={showModal}
          >
            <strong className="transition-colors group-hover:text-green-800">
              {fullname}
            </strong>

            <small className="text-gray-500 transition-colors group-hover:text-green-800">
              {formatMemberId(enfant.identifiant)}/MSBC-enf
            </small>
          </button>
        </span>
        <button
          disabled={!canConsult}
          onClick={() => consult(enfant.identifiant)}
          className="flex gap-1 border-none rounded-xl bg-white p-1 
                  shadow cursor-pointer transition-all hover:bg-green-100 hover:text-slate-800 text-[.8em] font-bold"
        >
          <span className="font-bold text-[.8em] flex gap-1">
            Ordonnance
            <LuArrowUpRight size={10} />
          </span>
        </button>
      </span>
    </div>
  );
}
