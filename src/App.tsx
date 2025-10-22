import { useState } from "react";
import CardModal from "./components/CardModal";

export default function App() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <div className="space-y-4 text-center m-10">
        <button
          onClick={() => setOpen(true)}
          className="px-5 py-2 rounded bg-blue-600 hover:bg-blue-500"
        >
          Card
        </button>
      </div>

      <CardModal
        isOpen={open}
        onClose={() => setOpen(false)}
        initialTitle="Cyber"
      />
    </div>
  );
}