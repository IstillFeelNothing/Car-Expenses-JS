interface PaginationProps {
  page: number
  totalPages: number
  disabled?: boolean
  onPageChange: (page: number) => void
}

export function Pagination({
  page,
  totalPages,
  disabled = false,
  onPageChange,
}: PaginationProps) {
  const pages = Math.max(totalPages, 1)

  return (
    <nav className="pagination" aria-label="Сторінки">
      <button
        type="button"
        className="button"
        disabled={disabled || page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        ← Назад
      </button>
      <span className="pagination-info">
        Сторінка {page} з {pages}
      </span>
      <button
        type="button"
        className="button"
        disabled={disabled || page >= pages}
        onClick={() => onPageChange(page + 1)}
      >
        Далі →
      </button>
    </nav>
  )
}
