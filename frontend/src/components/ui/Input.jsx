export default function Input({
  value,
  onChange,
  placeholder,
  type = "text",
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className="
        w-full
        rounded-lg
        border
        border-gray-300
        px-4
        py-3
        focus:outline-none
        focus:ring-2
        focus:ring-indigo-500
      "
    />
  );
}