"""Read a local public Intervals.icu OpenAPI snapshot. No network or OAuth."""
import hashlib, json, pathlib, sys
data=pathlib.Path(sys.argv[1]).read_bytes()
api=json.loads(data)
paths=api['paths']
components=api['components']['schemas']
result=dict(source='https://intervals.icu/api/v1/docs',sha256=hashlib.sha256(data).hexdigest(),
            calendar={k:v[method]['responses']['200'] for k,method in [
                ('/api/v1/athlete/{id}/events/bulk','post'),
                ('/api/v1/athlete/{id}/events/bulk-delete','put')] for v in [paths[k]]},
            fields={k:components['Event']['properties'][k] for k in ['id','external_id','start_date_local','oauth_client_id']},
            deletion=components['DeleteEventsResponse'])
print(json.dumps(result,indent=2))
