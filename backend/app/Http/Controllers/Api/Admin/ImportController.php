<?php

namespace App\Http\Controllers\Api\Admin;

use App\Models\Import;
use App\Models\User;
use App\Services\MemberImport;
use App\Support\ApiError;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Writer\CSV\Writer;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Bringing members over from another system: check, save in steps, invite, or take back. */
class ImportController
{
    public function __construct(private MemberImport $members) {}

    public function index(): JsonResponse
    {
        return response()->json(['data' => Import::latest('id')->limit(20)->get()->map($this->row(...))]);
    }

    public function template(): StreamedResponse
    {
        return response()->streamDownload(function () {
            $writer = new Writer;
            $writer->openToFile('php://output');
            $writer->addRow(Row::fromValues(MemberImport::headings()));
            $writer->addRow(Row::fromValues([
                'Anna', 'Example', '14/03/2017', 'Female', 'SCT-1001', '01/09/2025', '', '07700 900123', '', '12', 'Example Street', '', 'Ashford', 'Surrey', 'TW15 0AA',
                'Karen', 'Example', 'karen@example.com', 'Karen Example', 'Mother', '07700 900123', 'Year 4', 'None', 'N', 'Junior Tots Plan', '01/01/2027', '31/01/2027', '',
            ]));
            $writer->close();
        }, 'member-import-template.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    public function check(Request $request): JsonResponse
    {
        $request->validate(['file' => ['required', 'file', 'max:10240']], ['file.*' => 'Please choose a CSV or Excel file up to 10 MB.']);

        return response()->json(['data' => $this->members->check($request->file('file'))], 201);
    }

    public function step(Import $import): JsonResponse
    {
        return response()->json(['data' => $this->row($this->members->step($import))]);
    }

    public function invite(Import $import): JsonResponse
    {
        if ($import->path || $import->undone_at) {
            throw new ApiError('not_finished', 'Only the people of a finished import can be invited.', 409);
        }

        return response()->json(['data' => ['waiting' => $this->members->invite($import)]]);
    }

    public function undo(Import $import): JsonResponse
    {
        if ($import->undone_at) {
            throw new ApiError('undone', 'This import is already taken back.', 409);
        }
        $result = $this->members->undo($import);

        return response()->json(['data' => [...$this->row($import), ...$result]]);
    }

    private function row(Import $import): array
    {
        return [
            ...$import->only('id', 'file_name', 'total', 'processed', 'parents', 'players', 'memberships', 'skipped', 'undone_at', 'created_at'),
            'is_finished' => $import->path === null, 'to_invite' => User::where('import_id', $import->id)->where('is_active', true)->whereNull('invited_at')->whereNull('last_login_at')->count(),
        ];
    }
}
