"use client";

import React from "react";
import MyInspireTagLoader from "@/components/loading/MyInspireTagLoader";

const Loader = ({ fullScreen = true }) => {
  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0B0B0B] select-none">
        <MyInspireTagLoader fullScreen={true} />
      </div>
    );
  }

  return (
    <div className="w-full h-full min-h-[220px] bg-[#0B0B0B] select-none">
      <MyInspireTagLoader fullScreen={false} />
    </div>
  );
};

export default Loader;
