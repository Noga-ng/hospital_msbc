import type { Person } from "../../service/hospital/contracts";
import PhotoLink from "../../service/Setups/photoSetup";
import { LuArrowUpRight } from "react-icons/lu";

interface ConjointProps {
  conjoint: Person;
  show: (status: "conjoint", photo: string) => void;
  showModal: () => void;
  consult: (id: string) => void;
  canConsult?: boolean;
}

export default function ConjointState({
  conjoint,
  show,
  showModal,
  consult,
  canConsult = false,
}: ConjointProps) {
  const fullname = `${conjoint.noms}  ${conjoint.prenoms}`;

  return (
    <div className="profile-conjointe">
      <span
        className="w-20 h-20 flex items-center-safe justify-center 
              bg-amber-300/55 overflow-hidden rounded-2xl"
      >
        {conjoint.photo ? (
          <img
            src={conjoint.photo ? PhotoLink("conjoint", conjoint.photo) : ``}
            className="w-full h-full flex items-center-safe cursor-pointer
               justify-center-safe text-4xl text-white font-black object-cover"
            alt={conjoint.noms?.charAt(0)}
            onClick={() => conjoint.photo && show("conjoint", conjoint.photo)}
          />
        ) : (
          <span
            aria-label="Sans photo"
            className="font-bold text-4xl text-amber-800"
          >
            {conjoint.noms?.charAt(0) || "N"}
          </span>
        )}
      </span>
      <div className="flex sm:flex-row! flex-1 justify-between items-center-safe">
        <button
          type="button"
          onClick={showModal}
          className="flex flex-col items-start border-none bg-transparent p-1 cursor-pointer 
          transition-colors hover:text-green-800"
        >
          <h2 className="text-2xl transition-colors group-hover:text-green-800">
            {fullname ?? ""}
          </h2>
          <p
            aria-label="profession de membres"
            className="transition-colors group-hover:text-green-800"
          >
            {conjoint.identifiant ?? ""}-MSBC/conj
          </p>
          <p
            aria-label="profession de membres"
            className="transition-colors group-hover:text-green-800"
          >
            téléphone : {conjoint.telephone}
          </p>
        </button>
        <button
          disabled={!canConsult}
          onClick={() => consult(conjoint.identifiant)}
          className="flex gap-1 border-none rounded-xl bg-white p-1 
          shadow cursor-pointer transition-all hover:bg-green-100 hover:text-slate-800 text-[.8em] font-bold"
        >
          <span className="font-bold text-[.8em] flex gap-1">
            Ordonnance
            <LuArrowUpRight size={10} />
          </span>
        </button>
      </div>
    </div>
  );
}
