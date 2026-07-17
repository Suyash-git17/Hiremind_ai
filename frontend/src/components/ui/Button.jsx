export default function Button({
  children,
  onClick,
  type = "button",
  disabled = false,
  className = "",
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`
        px-5 py-2.5
        rounded-lg
        bg-indigo-600
        hover:bg-indigo-700
        disabled:bg-gray-400
        text-white
        font-medium
        transition
        duration-200
        shadow
        ${className}
      `}
    >
      {children}
    </button>
  );
}