"use client"

import { useState } from "react"
import { DataTable } from "@/components/data-table"
import { AddResourceTypeForm } from "./add-resource-type-form"
import type { ResourceTypeDto } from "@/lib/service/HsService"
import { createColumns } from "./columns"

interface ResourceTypeTableProps {
  /** Null when they could not be loaded, which must not read as none. */
  data: ResourceTypeDto[] | null
  totalCount?: number
}

export function ResourceTypeTable({ data, totalCount }: Readonly<ResourceTypeTableProps>) {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false)
    const [editingResourceType, setEditingResourceType] = useState<ResourceTypeDto | null>(null)
    
    const handleEdit = (resourceType: ResourceTypeDto) => {
        setEditingResourceType(resourceType)
        setIsDrawerOpen(true)
    }

    const handleClose = () => {
        setIsDrawerOpen(false)
        setEditingResourceType(null)
    }

    const columns = createColumns({
        onEdit: handleEdit,
    })

    return (
        <>
            <DataTable 
                columns={columns} 
                data={data} 
                totalCount={totalCount}
                showTypeFilter={true}
            />
            <AddResourceTypeForm
                key={editingResourceType?.id || 'create'}
                isOpen={isDrawerOpen}
                onClose={handleClose}
                editingResourceType={editingResourceType}
            />
        </>
    )
}

