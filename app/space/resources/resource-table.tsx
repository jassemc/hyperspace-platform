"use client"

import { useEffect, useRef, useState } from "react"
import { DataTable } from "@/components/data-table"
import { AddResourceForm } from "./add-resource-form"
import { useAddressRecord } from "@/components/beside/use-address-record"
import { PanelPending } from "@/components/beside/panel-sheet"
import { openRoomAction } from "./panel-data"
import type { ResourceDto } from "@/lib/service/HsService"
import type { statusTabs } from "./resource-status"
import type { PageFacts } from "./card-facts"
import { isRoomOpen, toggleRoom } from "./open-rooms"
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
    const [others, setOthers] = useState<string[]>([])
    const openRooms = { others, address: selected.id }
    const clicked = useRef<string | null>(null)
    const toggle = (id: string) => {
        const next = toggleRoom(openRooms, id)
        clicked.current = next.address
        setOthers(next.others)
        if (next.address !== selected.id) selected.select(next.address)
    }

    // A room opened by a link or the search may be far down the list.
    const { id: addressId, record } = selected
    const shown = Boolean(record)
    useEffect(() => {
        if (!addressId || !shown || addressId === clicked.current) return
        clicked.current = addressId
        const button = document.querySelector<HTMLElement>(`[data-room="${addressId}"]`)
        button?.closest("article")?.scrollIntoView({ block: "nearest" })
        button?.focus({ preventScroll: true })
    }, [addressId, shown])

    const card = (room: ResourceDto) => (
        <RoomCard
            key={room.id}
            room={room}
            facts={facts}
            typeName={resourceTypeNames[room.resourceTypeId]}
            open={isRoomOpen(openRooms, room.id)}
            onToggle={() => toggle(room.id)}
            canManage={canManage}
            onEdit={handleEdit}
            busy={room.id === addressId && selected.checking}
        />
    )
    const elsewhere = addressId && !data?.some(({ id }) => id === addressId)

    return (
        <>
            <DataTable
                card={card}
                // The room of a link or the search, when it is not on this page of the list.
                pinned={
                    elsewhere &&
                    (record ? (
                        card(record)
                    ) : (
                        <PanelPending noun="room" failed={record === null} inSheet={false} onClose={() => selected.select(null)} />
                    ))
                }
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
