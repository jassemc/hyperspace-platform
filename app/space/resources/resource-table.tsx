"use client"

import { useState } from "react"
import { DataTable } from "@/components/data-table"
import { AddResourceForm } from "./add-resource-form"
import { useAddressRecord } from "@/components/beside/use-address-record"
import { useOpenCards } from "@/components/cards/use-open-cards"
import { openRoomAction } from "./panel-data"
import type { ResourceDto } from "@/lib/service/HsService"
import type { statusTabs } from "./resource-status"
import type { PageFacts } from "./card-facts"
import { RoomCard } from "./room-card"

interface ResourceTableProps {
    /** Null when they could not be loaded, which must not read as none. */
    data: ResourceDto[] | null
    /** What is on in these rooms today, which comes after the list. */
    facts: Promise<PageFacts>
    totalCount?: number
    resourceTypeNames?: Record<string, string>
    /** The statuses with their numbers, and the number of all rooms, whatever tab is open. */
    tabs: ReturnType<typeof statusTabs>
    allCount?: number
    /** Only admins may change or archive a room. */
    canManage: boolean
}

export function ResourceTable({ data, facts, totalCount, resourceTypeNames = {}, tabs, allCount, canManage }: Readonly<ResourceTableProps>) {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false)
    const [editingResource, setEditingResource] = useState<ResourceDto | null>(null)

    const handleEdit = (resource: ResourceDto) => {
        setEditingResource(resource)
        setIsDrawerOpen(true)
    }

    const handleClose = () => {
        setIsDrawerOpen(false)
        setEditingResource(null)
    }

    const selected = useAddressRecord({ param: "room", rows: data, load: openRoomAction })
    const { cardProps, pinned } = useOpenCards(selected, "room")
    const card = (room: ResourceDto) => (
        <RoomCard
            key={room.id}
            room={room}
            facts={facts}
            typeName={resourceTypeNames[room.resourceTypeId]}
            canManage={canManage}
            onEdit={handleEdit}
            {...cardProps(room.id)}
        />
    )

    return (
        <>
            <DataTable
                card={card}
                // The room of a link or the search, when it is not on this page of the list.
                pinned={pinned(data, card)}
                serverSearch
                data={data}
                totalCount={totalCount}
                showStatusTabs={true}
                statusTabOptions={tabs}
                statusAllCount={allCount}
                searchElsewhere
                keepParams={["resourceTypeId"]}
            />
            <AddResourceForm
                key={editingResource?.id || 'create'}
                isOpen={isDrawerOpen}
                onClose={handleClose}
                editingResource={editingResource}
            />
        </>
    )
}
